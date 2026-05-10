import { db } from "../firebase";
import { 
  collection, 
  addDoc, 
  getDocs, 
  doc, 
  updateDoc, 
  deleteDoc, 
  getDoc 
} from "firebase/firestore";

// Helper to check if Firebase is configured
const isFirebaseConfigured = () => {
  return db.app.options.apiKey && db.app.options.apiKey !== "YOUR_API_KEY";
};

const COLLECTION_NAME = "invoices";

// LocalStorage Fallback
const getLocalInvoices = () => {
  const data = localStorage.getItem(COLLECTION_NAME);
  return data ? JSON.parse(data) : [];
};

const saveLocalInvoices = (invoices) => {
  localStorage.setItem(COLLECTION_NAME, JSON.stringify(invoices));
};

const CLIENTS_KEY = "clients";

export const getClients = () => {
  const data = localStorage.getItem(CLIENTS_KEY);
  return data ? JSON.parse(data) : [];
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
    const querySnapshot = await getDocs(collection(db, COLLECTION_NAME));
    return querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
  } else {
    console.warn("Firebase not configured. Using LocalStorage.");
    return getLocalInvoices();
  }
};

export const getInvoiceById = async (id) => {
  if (isFirebaseConfigured()) {
    const docRef = doc(db, COLLECTION_NAME, id);
    const docSnap = await getDoc(docRef);
    if (docSnap.exists()) {
      return { id: docSnap.id, ...docSnap.data() };
    }
    return null;
  } else {
    const invoices = getLocalInvoices();
    return invoices.find(inv => inv.id === id) || null;
  }
};

export const createInvoice = async (invoiceData) => {
  if (isFirebaseConfigured()) {
    const docRef = await addDoc(collection(db, COLLECTION_NAME), invoiceData);
    return docRef.id;
  } else {
    const invoices = getLocalInvoices();
    const newId = crypto.randomUUID();
    const newInvoice = { id: newId, ...invoiceData };
    invoices.push(newInvoice);
    saveLocalInvoices(invoices);
    return newId;
  }
};

export const updateInvoice = async (id, invoiceData) => {
  if (isFirebaseConfigured()) {
    const docRef = doc(db, COLLECTION_NAME, id);
    await updateDoc(docRef, invoiceData);
  } else {
    const invoices = getLocalInvoices();
    const index = invoices.findIndex(inv => inv.id === id);
    if (index > -1) {
      invoices[index] = { ...invoices[index], ...invoiceData };
      saveLocalInvoices(invoices);
    }
  }
};

export const deleteInvoice = async (id) => {
  if (isFirebaseConfigured()) {
    const docRef = doc(db, COLLECTION_NAME, id);
    await deleteDoc(docRef);
  } else {
    const invoices = getLocalInvoices();
    const filtered = invoices.filter(inv => inv.id !== id);
    saveLocalInvoices(filtered);
  }
};
