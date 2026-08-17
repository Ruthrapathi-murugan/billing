import { db, auth } from "../firebase";
import { 
  collection, 
  addDoc, 
  getDocs, 
  doc, 
  updateDoc, 
  deleteDoc, 
  getDoc 
} from "firebase/firestore";
import { signInAnonymously } from "firebase/auth";

const FIREBASE_PLACEHOLDERS = new Set([
  "",
  "YOUR_API_KEY",
  "YOUR_AUTH_DOMAIN",
  "YOUR_PROJECT_ID",
  "YOUR_STORAGE_BUCKET",
  "YOUR_MESSAGING_SENDER_ID",
  "YOUR_APP_ID",
  "YOUR_MEASUREMENT_ID"
]);

// Helper to check if Firebase is configured
const isFirebaseConfigured = () => {
  const options = db?.app?.options || {};
  const requiredFields = ["apiKey", "authDomain", "projectId", "appId"];

  return requiredFields.every((field) => {
    const value = options[field];
    return typeof value === "string" && value.trim() !== "" && !FIREBASE_PLACEHOLDERS.has(value);
  });
};

const COLLECTION_NAME = "invoices";
const QUOTATIONS_COLLECTION_NAME = "quotations";
let authPromise = null;

const ensureFirebaseAuth = async () => {
  if (!isFirebaseConfigured() || !auth) return;
  if (auth.currentUser) return;
  if (!authPromise) {
    authPromise = signInAnonymously(auth)
      .then((userCredential) => {
        console.log("Anonymous Firebase sign-in successful.");
        return userCredential;
      })
      .catch((error) => {
        console.error("Anonymous Firebase sign-in failed. Make sure Anonymous Auth is enabled in Firebase Console.", error);
        authPromise = null;
        return null;
      });
  }
  try {
    await authPromise;
  } catch (error) {
    console.error("Error waiting for auth promise:", error);
  }
};

const convertFirestoreValue = (value) => {
  if (!value || typeof value !== "object") return value;

  if (value.stringValue !== undefined) return value.stringValue;
  if (value.integerValue !== undefined) return Number(value.integerValue);
  if (value.doubleValue !== undefined) return Number(value.doubleValue);
  if (value.booleanValue !== undefined) return value.booleanValue;
  if (value.nullValue !== undefined) return null;
  if (value.timestampValue) return new Date(value.timestampValue);
  if (value.arrayValue?.values) {
    return value.arrayValue.values.map(convertFirestoreValue);
  }
  if (value.mapValue?.fields) {
    return Object.fromEntries(
      Object.entries(value.mapValue.fields).map(([key, fieldValue]) => [key, convertFirestoreValue(fieldValue)])
    );
  }

  return value;
};

const convertFirestoreDocument = (doc) => {
  const data = doc.fields
    ? Object.fromEntries(
        Object.entries(doc.fields).map(([key, fieldValue]) => [key, convertFirestoreValue(fieldValue)])
      )
    : {};

  const id = doc.name?.split("/").pop() || "";
  return { id, ...data };
};

const fetchFirestoreDocuments = async (documentPath) => {
  const projectId = db?.app?.options?.projectId;
  const apiKey = db?.app?.options?.apiKey;

  if (!projectId || !apiKey) {
    throw new Error("Firebase project configuration is missing.");
  }

  // Ensure auth is set up first
  await ensureFirebaseAuth();

  // Try to get ID token if user is signed in
  let idToken = null;
  if (auth?.currentUser) {
    try {
      idToken = await auth.currentUser.getIdToken();
    } catch (error) {
      console.warn("Failed to get ID token:", error);
    }
  }

  const url = `https://firestore.googleapis.com/v1/projects/${projectId}/databases/(default)/documents/${documentPath}`;
  const headers = {
    "Content-Type": "application/json",
  };

  // Add authorization header if we have a token
  if (idToken) {
    headers["Authorization"] = `Bearer ${idToken}`;
  }

  const response = await fetch(`${url}?key=${apiKey}`, {
    method: "GET",
    headers,
  });

  if (!response.ok) {
    const errorText = await response.text();
    console.error(`Firestore REST API error (${response.status}):`, errorText);
    throw new Error(`Firestore REST request failed (${response.status}): ${errorText}`);
  }

  const payload = await response.json();
  console.log("Firestore REST response:", payload);
  return Array.isArray(payload.documents) ? payload.documents.map(convertFirestoreDocument) : [];
};

// LocalStorage Fallback
const getLocalInvoices = () => {
  const data = localStorage.getItem(COLLECTION_NAME);
  return data ? JSON.parse(data) : [];
};

const saveLocalInvoices = (invoices) => {
  localStorage.setItem(COLLECTION_NAME, JSON.stringify(invoices));
};

const CLIENTS_KEY = "clients";
const QUOTATIONS_KEY = "quotations";

export const getClients = () => {
  const data = localStorage.getItem(CLIENTS_KEY);
  return data ? JSON.parse(data) : [];
};

const getLocalQuotations = () => {
  const data = localStorage.getItem(QUOTATIONS_KEY);
  return data ? JSON.parse(data) : [];
};

const saveLocalQuotations = (quotations) => {
  localStorage.setItem(QUOTATIONS_KEY, JSON.stringify(quotations));
};

export const saveClient = (clientData) => {
  if (!clientData.clientMobile) return;
  
  let clients = getClients();
  const index = clients.findIndex(c => c.clientMobile === clientData.clientMobile);
  
  const newClient = {
    clientMobile: clientData.clientMobile,
    clientName: clientData.clientName,
    clientEmail: clientData.clientEmail,
    clientAddress: clientData.clientAddress,
    clientGST: clientData.clientGST
  };

  if (index > -1) {
    clients[index] = { ...clients[index], ...newClient };
  } else {
    clients.push(newClient);
  }
  
  localStorage.setItem(CLIENTS_KEY, JSON.stringify(clients));
};

export const getInvoices = async () => {
  if (isFirebaseConfigured()) {
    try {
      await ensureFirebaseAuth();
      console.log("Attempting Firestore SDK query...");
      const querySnapshot = await getDocs(collection(db, COLLECTION_NAME));
      const docs = querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      console.log("Successfully fetched invoices from Firestore:", docs.length);
      return docs;
    } catch (error) {
      console.error("Firebase SDK query failed:", error?.message || error);
      console.log("Trying REST fallback...");
      try {
        const docs = await fetchFirestoreDocuments(COLLECTION_NAME);
        console.log("Successfully fetched from REST:", docs.length);
        return docs;
      } catch (restError) {
        console.error("Firestore REST fallback also failed:", restError?.message || restError);
      }
    }
  }

  console.warn("Firebase not properly configured or unreachable. Using LocalStorage.");
  return getLocalInvoices();
};

export const getInvoiceById = async (id) => {
  if (isFirebaseConfigured()) {
    try {
      await ensureFirebaseAuth();
      console.log("Attempting Firestore SDK lookup for:", id);
      const docRef = doc(db, COLLECTION_NAME, id);
      const docSnap = await getDoc(docRef);
      if (docSnap.exists()) {
        console.log("Successfully fetched invoice from Firestore:", id);
        return { id: docSnap.id, ...docSnap.data() };
      }
      console.log("Invoice not found in Firestore:", id);
      return null;
    } catch (error) {
      console.error("Firebase SDK lookup failed:", error?.message || error);
      console.log("Trying REST fallback...");
      try {
        const docs = await fetchFirestoreDocuments(`${COLLECTION_NAME}/${id}`);
        console.log("Successfully fetched from REST:", id);
        return docs[0] || null;
      } catch (restError) {
        console.error("Firestore REST lookup also failed:", restError?.message || restError);
      }
    }
  }

  const invoices = getLocalInvoices();
  return invoices.find(inv => inv.id === id) || null;
};

export const createInvoice = async (invoiceData) => {
  if (isFirebaseConfigured()) {
    try {
      await ensureFirebaseAuth();
      const docRef = await addDoc(collection(db, COLLECTION_NAME), invoiceData);
      return docRef.id;
    } catch (error) {
      console.warn("Firebase create failed. Using LocalStorage.", error);
    }
  }

  const invoices = getLocalInvoices();
  const newId = crypto.randomUUID();
  const newInvoice = { id: newId, ...invoiceData };
  invoices.push(newInvoice);
  saveLocalInvoices(invoices);
  return newId;
};

export const updateInvoice = async (id, invoiceData) => {
  if (isFirebaseConfigured()) {
    try {
      await ensureFirebaseAuth();
      const docRef = doc(db, COLLECTION_NAME, id);
      await updateDoc(docRef, invoiceData);
      return;
    } catch (error) {
      console.warn("Firebase update failed. Using LocalStorage.", error);
    }
  }

  const invoices = getLocalInvoices();
  const index = invoices.findIndex(inv => inv.id === id);
  if (index > -1) {
    invoices[index] = { ...invoices[index], ...invoiceData };
    saveLocalInvoices(invoices);
  } else {
    const newInvoice = { id, ...invoiceData };
    invoices.push(newInvoice);
    saveLocalInvoices(invoices);
  }
};

export const deleteInvoice = async (id) => {
  if (isFirebaseConfigured()) {
    try {
      await ensureFirebaseAuth();
      const docRef = doc(db, COLLECTION_NAME, id);
      await deleteDoc(docRef);
      return;
    } catch (error) {
      console.warn("Firebase delete failed. Using LocalStorage.", error);
    }
  }

  const invoices = getLocalInvoices();
  const filtered = invoices.filter(inv => inv.id !== id);
  saveLocalInvoices(filtered);
};

export const getQuotations = async () => {
  if (isFirebaseConfigured()) {
    try {
      await ensureFirebaseAuth();
      const querySnapshot = await getDocs(collection(db, QUOTATIONS_COLLECTION_NAME));
      return querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    } catch (error) {
      console.error("Firebase quote query failed:", error?.message || error);
      try {
        const docs = await fetchFirestoreDocuments(QUOTATIONS_COLLECTION_NAME);
        return docs;
      } catch (restError) {
        console.error("Firestore quote REST fallback also failed:", restError?.message || restError);
      }
    }
  }

  console.warn("Firebase not properly configured or unreachable. Using LocalStorage for quotations.");
  return getLocalQuotations();
};

export const getQuotationById = async (id) => {
  if (isFirebaseConfigured()) {
    try {
      await ensureFirebaseAuth();
      const docRef = doc(db, QUOTATIONS_COLLECTION_NAME, id);
      const docSnap = await getDoc(docRef);
      if (docSnap.exists()) return { id: docSnap.id, ...docSnap.data() };
      return null;
    } catch (error) {
      console.error("Firebase quote lookup failed:", error?.message || error);
      try {
        const docs = await fetchFirestoreDocuments(`${QUOTATIONS_COLLECTION_NAME}/${id}`);
        return docs[0] || null;
      } catch (restError) {
        console.error("Firestore quote REST lookup also failed:", restError?.message || restError);
      }
    }
  }

  const quotations = getLocalQuotations();
  return quotations.find(quote => quote.id === id) || null;
};

export const createQuotation = async (quotationData) => {
  if (isFirebaseConfigured()) {
    try {
      await ensureFirebaseAuth();
      const docRef = await addDoc(collection(db, QUOTATIONS_COLLECTION_NAME), quotationData);
      return docRef.id;
    } catch (error) {
      console.warn("Firebase quote create failed. Using LocalStorage.", error);
    }
  }

  const quotations = getLocalQuotations();
  const newId = crypto.randomUUID();
  const newQuotation = { id: newId, ...quotationData };
  quotations.push(newQuotation);
  saveLocalQuotations(quotations);
  return newId;
};

export const updateQuotation = async (id, quotationData) => {
  if (isFirebaseConfigured()) {
    try {
      await ensureFirebaseAuth();
      const docRef = doc(db, QUOTATIONS_COLLECTION_NAME, id);
      await updateDoc(docRef, quotationData);
      return;
    } catch (error) {
      console.warn("Firebase quote update failed. Using LocalStorage.", error);
    }
  }

  const quotations = getLocalQuotations();
  const index = quotations.findIndex(quote => quote.id === id);
  if (index > -1) {
    quotations[index] = { ...quotations[index], ...quotationData };
    saveLocalQuotations(quotations);
  } else {
    const newQuotation = { id, ...quotationData };
    quotations.push(newQuotation);
    saveLocalQuotations(quotations);
  }
};

export const deleteQuotation = async (id) => {
  if (isFirebaseConfigured()) {
    try {
      await ensureFirebaseAuth();
      const docRef = doc(db, QUOTATIONS_COLLECTION_NAME, id);
      await deleteDoc(docRef);
      return;
    } catch (error) {
      console.warn("Firebase quote delete failed. Using LocalStorage.", error);
    }
  }

  const quotations = getLocalQuotations();
  const filtered = quotations.filter(quote => quote.id !== id);
  saveLocalQuotations(filtered);
};
