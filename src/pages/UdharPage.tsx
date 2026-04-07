import { useState } from 'react';
import { ArrowLeft, Search, Plus, User, Phone, ChevronRight, Bell, Clock, Trash2, Edit2, MessageCircle, X } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { getUdharCustomers, saveUdharCustomers, getUdharTransactions, saveUdharTransactions, getCustomerBalance, getOverdueUdharCustomers } from '@/lib/store';
import { useLanguage } from '@/contexts/LanguageContext';
import { UdharCustomer, UdharTransaction } from '@/lib/types';
import AppLayout from '@/components/AppLayout';
import { toast } from 'sonner';

const UdharPage = () => {
  const navigate = useNavigate();
  const { t } = useLanguage();
  const [customers, setCustomers] = useState<UdharCustomer[]>(getUdharCustomers());
  const [transactions, setTransactions] = useState<UdharTransaction[]>(getUdharTransactions());
  const [search, setSearch] = useState('');
  const [showAdd, setShowAdd] = useState(false);
  const [selectedCustomer, setSelectedCustomer] = useState<string | null>(null);
  const [showTxnForm, setShowTxnForm] = useState<'credit' | 'payment' | null>(null);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [txnAmount, setTxnAmount] = useState('');
  const [txnDesc, setTxnDesc] = useState('');
  const [editingCustomer, setEditingCustomer] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [editPhone, setEditPhone] = useState('');
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);
  const [deleteTxnConfirm, setDeleteTxnConfirm] = useState<string | null>(null);

  const filtered = customers.filter(c => c.name.toLowerCase().includes(search.toLowerCase()) || c.phone.includes(search));
  const overdueCustomers = getOverdueUdharCustomers(7);

  const addCustomer = () => {
    if (!name) { toast.error(t('udhar.enterName')); return; }
    const newC: UdharCustomer = { id: crypto.randomUUID(), name, phone, createdAt: new Date().toISOString() };
    const updated = [...customers, newC];
    setCustomers(updated); saveUdharCustomers(updated);
    setName(''); setPhone(''); setShowAdd(false);
    toast.success(t('udhar.customerAdded'));
  };

  const updateCustomer = (id: string) => {
    if (!editName) { toast.error('Enter customer name'); return; }
    const updated = customers.map(c => c.id === id ? { ...c, name: editName, phone: editPhone } : c);
    setCustomers(updated); saveUdharCustomers(updated);
    setEditingCustomer(null);
    toast.success('Customer updated');
  };

  const deleteCustomer = (id: string) => {
    const customer = customers.find(c => c.id === id);
    const updated = customers.filter(c => c.id !== id);
    const updatedTxns = transactions.filter(t => t.customerId !== id);
    setCustomers(updated); saveUdharCustomers(updated);
    setTransactions(updatedTxns); saveUdharTransactions(updatedTxns);
    setSelectedCustomer(null); setDeleteConfirm(null);
    toast.success(`${customer?.name || 'Customer'} removed`);
  };

  const deleteTransaction = (txnId: string) => {
    const updated = transactions.filter(t => t.id !== txnId);
    setTransactions(updated); saveUdharTransactions(updated);
    setDeleteTxnConfirm(null);
    toast.success('Transaction deleted');
  };

  const addTransaction = (notifyWhatsApp = false) => {
    if (!txnAmount || !showTxnForm || !selectedCustomer) return;
    const amount = Number(txnAmount);
    const txn: UdharTransaction = {
      id: crypto.randomUUID(), customerId: selectedCustomer, type: showTxnForm,
      amount,
      description: txnDesc || (showTxnForm === 'credit' ? 'Credit sale' : 'Payment received'),
      date: new Date().toISOString(),
    };
    const updated = [...transactions, txn];
    setTransactions(updated); saveUdharTransactions(updated);
    
    const customer = customers.find(c => c.id === selectedCustomer);
    const newBalance = updated
      .filter(t => t.customerId === selectedCustomer)
      .reduce((sum, t) => sum + (t.type === 'credit' ? t.amount : -t.amount), 0);

    // Send WhatsApp notification
    if (notifyWhatsApp && customer?.phone) {
      const msg = showTxnForm === 'credit'
        ? `Hi ${customer.name}, ₹${amount} ka udhar add hua hai. Total pending: ₹${newBalance}. Thank you!`
        : `Hi ${customer.name}, ₹${amount} payment received. Thank you! Remaining balance: ₹${Math.max(0, newBalance)}.`;
      window.open(`https://wa.me/91${customer.phone}?text=${encodeURIComponent(msg)}`, '_blank');
    }
    
    setTxnAmount(''); setTxnDesc(''); setShowTxnForm(null);
    toast.success(showTxnForm === 'credit' ? t('udhar.creditRecorded') : t('udhar.paymentRecorded'));
  };

  const sendWhatsAppReminder = (customer: UdharCustomer, balance: number) => {
    if (!customer.phone) { toast.error('No phone number for this customer'); return; }
    const msg = `Hi ${customer.name}, you have a pending payment of ₹${balance}. Please clear it at your convenience. Thank you!`;
    window.open(`https://wa.me/91${customer.phone}?text=${encodeURIComponent(msg)}`, '_blank');
    toast.success('Opening WhatsApp...');
  };

  const customerTxns = selectedCustomer ? transactions.filter(t => t.customerId === selectedCustomer) : [];
  const selectedCustomerData = customers.find(c => c.id === selectedCustomer);

  const inputClass = "w-full rounded-xl border border-border bg-card px-4 py-3 text-base focus:outline-none focus:ring-2 focus:ring-ring";

  // ─── Customer Detail View ───
  if (selectedCustomer && selectedCustomerData) {
    const balance = customerTxns.reduce((sum, t) => sum + (t.type === 'credit' ? t.amount : -t.amount), 0);
    const isEditing = editingCustomer === selectedCustomer;

    return (
      <AppLayout>
        <div className="page-container">
          <div className="page-header flex items-center gap-3">
            <button onClick={() => { setSelectedCustomer(null); setEditingCustomer(null); }}><ArrowLeft className="h-6 w-6" /></button>
            <div className="flex-1 min-w-0">
              {isEditing ? (
                <div className="space-y-1">
                  <input className="bg-transparent border-b border-primary text-lg font-bold w-full focus:outline-none text-foreground" value={editName} onChange={e => setEditName(e.target.value)} />
                  <input className="bg-transparent border-b border-border text-sm w-full focus:outline-none text-muted-foreground" value={editPhone} onChange={e => setEditPhone(e.target.value)} placeholder="Phone" />
                </div>
              ) : (
                <>
                  <h1 className="text-xl font-bold truncate">{selectedCustomerData.name}</h1>
                  <p className="text-sm text-muted-foreground">{selectedCustomerData.phone || 'No phone'}</p>
                </>
              )}
            </div>
            <div className="flex items-center gap-1 shrink-0">
              {isEditing ? (
                <>
                  <button onClick={() => updateCustomer(selectedCustomer)} className="rounded-lg bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground">Save</button>
                  <button onClick={() => setEditingCustomer(null)} className="rounded-lg border border-border px-3 py-1.5 text-xs text-muted-foreground">Cancel</button>
                </>
              ) : (
                <>
                  <button onClick={() => { setEditingCustomer(selectedCustomer); setEditName(selectedCustomerData.name); setEditPhone(selectedCustomerData.phone); }} className="flex h-8 w-8 items-center justify-center rounded-lg hover:bg-muted">
                    <Edit2 className="h-4 w-4 text-muted-foreground" />
                  </button>
                  <button onClick={() => setDeleteConfirm(selectedCustomer)} className="flex h-8 w-8 items-center justify-center rounded-lg hover:bg-destructive/10">
                    <Trash2 className="h-4 w-4 text-destructive" />
                  </button>
                </>
              )}
            </div>
          </div>

          {/* Delete Confirmation */}
          {deleteConfirm && (
            <div className="mx-4 mt-3 rounded-2xl border border-destructive/30 bg-destructive/5 p-4 space-y-3">
              <p className="text-sm font-medium text-foreground">Delete <strong>{selectedCustomerData.name}</strong> and all their transactions?</p>
              <div className="flex gap-2">
                <button onClick={() => deleteCustomer(deleteConfirm)} className="flex-1 rounded-xl bg-destructive py-2.5 text-sm font-semibold text-destructive-foreground">Yes, Delete</button>
                <button onClick={() => setDeleteConfirm(null)} className="flex-1 rounded-xl border border-border py-2.5 text-sm text-muted-foreground">Cancel</button>
              </div>
            </div>
          )}

          <div className="p-4 space-y-3">
            {/* Balance Card */}
            <div className="stat-card text-center">
              <p className="text-sm text-muted-foreground">{t('udhar.pendingUdhar')}</p>
              <p className={`text-3xl font-bold ${balance > 0 ? 'text-destructive' : 'text-accent'}`}>₹{Math.abs(balance).toLocaleString('en-IN')}</p>
              {balance <= 0 && <p className="text-sm text-accent">{t('udhar.allClear')}</p>}
            </div>

            {/* WhatsApp Reminder */}
            {balance > 0 && selectedCustomerData.phone && (
              <button
                onClick={() => sendWhatsAppReminder(selectedCustomerData, balance)}
                className="w-full flex items-center justify-center gap-2 rounded-xl bg-accent/10 border border-accent/30 py-3 text-sm font-semibold text-accent hover:bg-accent/20 transition-colors"
              >
                <MessageCircle className="h-4 w-4" />
                Send WhatsApp Reminder
              </button>
            )}

            {/* Action Buttons */}
            <div className="flex gap-2">
              <button className="flex-1 rounded-xl bg-destructive py-3 text-destructive-foreground font-semibold" onClick={() => setShowTxnForm('credit')}>{t('udhar.addUdhar')}</button>
              <button className="flex-1 rounded-xl bg-accent py-3 text-accent-foreground font-semibold" onClick={() => setShowTxnForm('payment')}>{t('udhar.addPayment')}</button>
            </div>

            {/* Transaction Form */}
            {showTxnForm && (
              <div className="rounded-2xl border border-border bg-card p-4 space-y-3">
                <h3 className="font-semibold text-foreground">{showTxnForm === 'credit' ? t('udhar.recordCredit') : t('udhar.recordPayment')}</h3>
                <input className={inputClass} placeholder={t('udhar.amount')} type="number" value={txnAmount} onChange={e => setTxnAmount(e.target.value)} />
                <input className={inputClass} placeholder={t('udhar.description')} value={txnDesc} onChange={e => setTxnDesc(e.target.value)} />
                <div className="flex gap-2">
                  <button className="flex-1 rounded-xl bg-primary py-3 text-primary-foreground font-semibold" onClick={() => addTransaction(false)}>{t('udhar.save')}</button>
                  {selectedCustomerData.phone && (
                    <button 
                      className="flex items-center gap-1.5 rounded-xl bg-accent py-3 px-4 text-accent-foreground font-semibold text-sm"
                      onClick={() => addTransaction(true)}
                    >
                      <MessageCircle className="h-4 w-4" />
                      Save & Notify
                    </button>
                  )}
                </div>
                <button className="w-full rounded-xl border border-border py-2.5 text-sm text-muted-foreground" onClick={() => setShowTxnForm(null)}>{t('udhar.cancel')}</button>
              </div>
            )}

            {/* Transaction History */}
            <h3 className="font-semibold text-foreground pt-2">{t('udhar.history')}</h3>
            {customerTxns.length === 0 && <p className="text-muted-foreground text-center py-4">{t('udhar.noTransactions')}</p>}
            {[...customerTxns].reverse().map(txn => (
              <div key={txn.id} className="flex items-center justify-between rounded-xl border border-border bg-card p-3">
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-foreground truncate">{txn.description}</p>
                  <p className="text-xs text-muted-foreground">{new Date(txn.date).toLocaleDateString('en-IN')} · {new Date(txn.date).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}</p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className={`font-bold ${txn.type === 'credit' ? 'text-destructive' : 'text-accent'}`}>
                    {txn.type === 'credit' ? '+' : '-'}₹{txn.amount.toLocaleString('en-IN')}
                  </span>
                  {deleteTxnConfirm === txn.id ? (
                    <div className="flex items-center gap-1">
                      <button onClick={() => deleteTransaction(txn.id)} className="rounded-lg bg-destructive px-2 py-1 text-[10px] text-destructive-foreground font-semibold">Delete</button>
                      <button onClick={() => setDeleteTxnConfirm(null)} className="rounded-lg border border-border px-2 py-1 text-[10px] text-muted-foreground">
                        <X className="h-3 w-3" />
                      </button>
                    </div>
                  ) : (
                    <button onClick={() => setDeleteTxnConfirm(txn.id)} className="flex h-7 w-7 items-center justify-center rounded-lg hover:bg-destructive/10">
                      <Trash2 className="h-3.5 w-3.5 text-muted-foreground" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </AppLayout>
    );
  }

  // ─── Customer List View ───
  return (
    <AppLayout>
      <div className="page-container">
        <div className="page-header flex items-center gap-3">
          <button onClick={() => navigate('/dashboard')}><ArrowLeft className="h-6 w-6" /></button>
          <h1 className="text-xl font-bold">{t('udhar.title')}</h1>
        </div>
        <div className="p-4 space-y-3">
          <div className="relative">
            <Search className="absolute left-3 top-3 h-5 w-5 text-muted-foreground" />
            <input className="search-input pl-10" placeholder={t('udhar.searchCustomer')} value={search} onChange={e => setSearch(e.target.value)} />
          </div>

          {/* Overdue Reminders */}
          {overdueCustomers.length > 0 && (
            <div className="rounded-2xl border border-warning/30 bg-warning/5 p-4">
              <div className="flex items-center gap-2 mb-2">
                <Bell className="h-5 w-5 text-warning" />
                <span className="font-semibold text-foreground">Payment Reminders</span>
              </div>
              {overdueCustomers.slice(0, 5).map(({ customer, balance, daysSince }) => (
                <div key={customer.id} className="flex items-center justify-between py-2 border-b border-warning/10 last:border-0">
                  <div>
                    <p className="text-sm font-medium text-foreground">{customer.name}</p>
                    <p className="text-xs text-muted-foreground flex items-center gap-1">
                      <Clock className="h-3 w-3" /> {daysSince} days overdue
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-destructive text-sm">₹{balance.toLocaleString('en-IN')}</span>
                    {customer.phone && (
                      <button
                        className="flex items-center gap-1 rounded-lg bg-accent/10 px-2 py-1 text-xs text-accent font-medium hover:bg-accent/20"
                        onClick={() => sendWhatsAppReminder(customer, balance)}
                      >
                        <MessageCircle className="h-3 w-3" /> Remind
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Add Customer Form */}
          {showAdd && (
            <div className="rounded-2xl border border-border bg-card p-4 space-y-3">
              <h3 className="font-semibold text-foreground">{t('udhar.addCustomer')}</h3>
              <div className="relative">
                <User className="absolute left-3 top-3 h-5 w-5 text-muted-foreground" />
                <input className={inputClass + " pl-10"} placeholder={t('udhar.customerName')} value={name} onChange={e => setName(e.target.value)} />
              </div>
              <div className="relative">
                <Phone className="absolute left-3 top-3 h-5 w-5 text-muted-foreground" />
                <input className={inputClass + " pl-10"} placeholder={t('udhar.phoneNumber')} value={phone} onChange={e => setPhone(e.target.value)} type="tel" />
              </div>
              <div className="flex gap-2">
                <button className="flex-1 rounded-xl bg-primary py-3 text-primary-foreground font-semibold" onClick={addCustomer}>{t('udhar.addBtn')}</button>
                <button className="rounded-xl border border-border px-4 py-3 text-muted-foreground" onClick={() => setShowAdd(false)}>{t('udhar.cancel')}</button>
              </div>
            </div>
          )}

          {/* Customer List */}
          {filtered.map(c => {
            const bal = getCustomerBalance(c.id);
            return (
              <div key={c.id} className="flex w-full items-center justify-between rounded-2xl border border-border bg-card p-4">
                <button className="flex-1 text-left min-w-0" onClick={() => setSelectedCustomer(c.id)}>
                  <p className="font-semibold text-foreground truncate">{c.name}</p>
                  <p className="text-sm text-muted-foreground">{c.phone || 'No phone'}</p>
                </button>
                <div className="flex items-center gap-2 shrink-0">
                  <span className={`font-bold ${bal > 0 ? 'text-destructive' : 'text-accent'}`}>₹{Math.abs(bal).toLocaleString('en-IN')}</span>
                  {bal > 0 && c.phone && (
                    <button
                      onClick={(e) => { e.stopPropagation(); sendWhatsAppReminder(c, bal); }}
                      className="flex h-8 w-8 items-center justify-center rounded-lg hover:bg-accent/10"
                    >
                      <MessageCircle className="h-4 w-4 text-accent" />
                    </button>
                  )}
                  <ChevronRight className="h-5 w-5 text-muted-foreground" />
                </div>
              </div>
            );
          })}
          {filtered.length === 0 && !showAdd && <p className="text-center text-muted-foreground py-8">{t('udhar.noCustomers')}</p>}
        </div>
        {!showAdd && (
          <button className="fab" onClick={() => setShowAdd(true)}>
            <Plus className="h-6 w-6" />
          </button>
        )}
      </div>
    </AppLayout>
  );
};

export default UdharPage;