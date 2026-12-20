import React from 'react';
import Head from 'next/head';
import { supabase, SHOP_ID, getSessionSafe } from '../lib/supabase';
import { diffShop } from '../lib/auditDiff';
import dynamic from 'next/dynamic';

const panelLoading = () => <div style={{ padding: 30, color: '#7a7663' }}>Loading…</div>;
const DevicesPanel = dynamic(() => import('./devices'), { ssr: false, loading: panelLoading });
import { MODULE_KEYS, moduleOfRoute } from '../lib/modules';
import { LoginCard, NewLoginFields, EditLoginFields, newLogin, ROLE_LABEL } from '../lib/ui/StaffLogin';
import { Icon, icon } from '../lib/ui/icons';
import SignPad from '../lib/ui/SignPad';
import { htmlToPdfFile, photoToJpeg, canShareFile, downloadFile, safeFileName } from '../lib/htmlPdf';
import { planSlipHtml, udharSlipHtml, receiptSlipHtml, dailyReportHtml, dailyReportText, REPORT_GROUPS, reportLineColor, DEFAULT_TAGLINE, SHARE_SLOT, withShareButton, WA_PDF_SLOT, withWaPdf, signPlaces, applySignatures, addPictures, stampLabels, setStamp, copyLabelOf, setCopyLabel, COPY_LABELS, fmtPhone } from '../lib/slip';
const AuditPanel = dynamic(() => import('./audit').then(m => m.Audit), { ssr: false, loading: panelLoading });
const RecoveryPanel = dynamic(() => import('./recovery').then(m => m.Recovery), { ssr: false, loading: panelLoading });
const AutomationPanel = dynamic(() => import('./automation').then(m => m.Automation), { ssr: false, loading: panelLoading });
const StockPanel = dynamic(() => import('./stock').then(m => m.Stock), { ssr: false, loading: panelLoading });

export default class App extends React.Component {
  _isDemo = false;

  _generateDemoData() {
    const now = Date.now();
    const id = (prefix, i) => prefix + '_' + (now - i * 86400000).toString(36);
    const d = (daysAgo) => { const dt = new Date(now - daysAgo * 86400000); return dt.toISOString().split('T')[0]; };

    const customers = [
      { id: id('c', 0), name: 'Ahmed Khan', nameUr: 'احمد خان', phone: '03001234567', cnic: '33100-1234567-1', address: 'Main Bazaar, Jhang', city: 'Jhang' },
      { id: id('c', 1), name: 'Bilal Hussain', nameUr: 'بلال حسین', phone: '03019876543', cnic: '33100-7654321-2', address: 'Mohalla Qadirabad', city: 'Chiniot' },
      { id: id('c', 2), name: 'Farhan Ali', nameUr: 'فرحان علی', phone: '03211112222', cnic: '33100-1112222-3', address: 'Faisalabad Road', city: 'Shorkot' },
      { id: id('c', 3), name: 'Hamza Tariq', nameUr: 'حمزہ طارق', phone: '03331234000', cnic: '33100-3334444-4', address: 'College Road', city: 'Sargodha' },
      { id: id('c', 4), name: 'Imran Mazari', nameUr: 'عمران مزاری', phone: '03451112233', cnic: '33100-5556666-5', address: 'GT Road', city: 'Sahiwal' },
      { id: id('c', 5), name: 'Kashif Sial', nameUr: 'کاشف سیال', phone: '03009991111', cnic: '33100-9991111-6', address: 'Tehsil Bazar', city: 'Jhang' },
      { id: id('c', 6), name: 'Nasir Bhatti', nameUr: 'ناصر بھٹی', phone: '03167778888', cnic: '33100-7778888-7', address: 'Chowk Bazaar', city: 'Chiniot' },
      { id: id('c', 7), name: 'Rizwan Chattha', nameUr: 'رضوان چٹھا', phone: '03027773333', cnic: '33100-2224444-8', address: 'Railway Road', city: 'Shorkot' },
    ];

    const products = [
      { id: id('p', 0), name: 'Samsung Galaxy A15', nameUr: 'سیمسنگ A15', category: 'Mobile', price: 42000, costPrice: 36000, stock: 5, emoji: '📱' },
      { id: id('p', 1), name: 'Infinix Hot 50', nameUr: 'انفنکس ہاٹ 50', category: 'Mobile', price: 35000, costPrice: 29000, stock: 8, emoji: '📱' },
      { id: id('p', 2), name: 'Honda CD 70', nameUr: 'ہونڈا CD 70', category: 'Bike', price: 155000, costPrice: 140000, stock: 3, emoji: '🏍️' },
      { id: id('p', 3), name: 'Oppo A60', nameUr: 'اوپو A60', category: 'Mobile', price: 48000, costPrice: 41000, stock: 4, emoji: '📱' },
      { id: id('p', 4), name: 'Dawlance Fridge 9178', nameUr: 'ڈالنس فریج', category: 'Appliance', price: 85000, costPrice: 72000, stock: 2, emoji: '🧊' },
      { id: id('p', 5), name: 'Vivo Y28', nameUr: 'ویوو Y28', category: 'Mobile', price: 52000, costPrice: 44000, stock: 6, emoji: '📱' },
      { id: id('p', 6), name: 'United 125cc', nameUr: 'یونائیٹڈ 125', category: 'Bike', price: 195000, costPrice: 175000, stock: 2, emoji: '🏍️' },
    ];

    const plans = [];
    const pairings = [
      [0, 0, 42000, 10000, 6], [1, 1, 38000, 8000, 6], [2, 2, 165000, 40000, 12],
      [3, 3, 50000, 12000, 6], [4, 4, 95000, 20000, 10], [5, 5, 55000, 15000, 8],
      [6, 6, 210000, 50000, 12], [7, 0, 42000, 10000, 6],
    ];
    pairings.forEach(function(pair, idx) {
      var ci = pair[0], pi = pair[1], total = pair[2], dp = pair[3], months = pair[4];
      var remaining = total - dp;
      var inst = Math.ceil(remaining / months);
      var schedule = [];
      for (var m = 1; m <= months; m++) {
        var due = d(60 - m * 30);
        var isPaid = m <= Math.floor(months * 0.4 + idx * 0.3);
        schedule.push({ n: m, month: m, dueDate: due, amount: inst, paid: isPaid, amountPaid: isPaid ? inst : 0, paidDate: isPaid ? due : null, status: isPaid ? 'paid' : (due < d(0) ? 'overdue' : 'upcoming') });
      }
      var vSeq = (idx + 1).toString().padStart(3, '0');
      plans.push({
        id: id('pl', idx), voucherNo: 'VCH-' + new Date().getFullYear() + '-' + vSeq,
        customerId: customers[ci].id, productId: products[pi].id,
        total: total, down: dp, totalPrice: total, downPayment: dp,
        months: months, monthly: inst, installmentAmount: inst,
        startDate: d(60), status: 'active', schedule: schedule, accountId: 'acc_cash',
      });
    });

    var udpiEntries = [];
    var udharPeople = ['Usman Lohar', 'Tahir Mazari', 'Sajjad Oil Depot', 'Khalid Electrician', 'Waqas Tailor', 'Amjad Karyana'];
    var directions = ['lent', 'lent', 'borrowed', 'lent', 'borrowed', 'lent'];
    var amounts = [15000, 8000, 25000, 12000, 5000, 32000];
    udharPeople.forEach(function(person, i) {
      udpiEntries.push({
        id: id('udpi', i), person: person, direction: directions[i], amount: amounts[i],
        date: d(i * 3 + 1), accountId: 'acc_cash', note: '', returned: false, returnedAmount: 0,
      });
      if (i < 3) {
        udpiEntries.push({
          id: id('udpi', 20 + i), person: person, direction: directions[i] === 'lent' ? 'borrowed' : 'lent',
          amount: Math.floor(amounts[i] * 0.3), date: d(i), accountId: 'acc_cash', note: 'Partial return', returned: false, returnedAmount: 0,
        });
      }
    });

    var ledger = [];
    var expenses = [
      ['Shop Rent', 'rent', 25000], ['Electricity Bill', 'utility', 4500], ['Staff Salary', 'salary', 35000],
      ['Transport', 'transport', 3000], ['Tea & Misc', 'misc', 2000],
    ];
    expenses.forEach(function(exp, i) {
      ledger.push({ id: id('le', i), type: 'expense', amount: exp[2], category: exp[1], accountId: 'acc_cash', date: d(i * 2), note: exp[0] });
    });
    ledger.push({ id: id('le', 10), type: 'income', amount: 50000, category: 'sales', accountId: 'acc_cash', date: d(1), note: 'Cash sales' });
    ledger.push({ id: id('le', 11), type: 'income', amount: 18000, category: 'collection', accountId: 'acc_ep', date: d(0), note: 'EasyPaisa collection' });

    return {
      customers: customers, products: products, plans: plans, udpiEntries: udpiEntries, ledger: ledger, invoices: [], staff: [],
      settings: {
        businessName: 'Sadar Electronics', shopName: 'Sadar Electronics', ownerName: 'Rehan Malik', city: 'Jhang',
        graceDays: 3, lateFeeFlat: 500, lateFeePerDay: 0, maxLateFee: 2000,
        accounts: [
          { id: 'acc_cash', name: 'Cash in Hand', nameUr: 'نقد', emoji: '💵', balance: 50000 },
          { id: 'acc_ep', name: 'EasyPaisa', nameUr: 'ایزی پیسہ', emoji: '📱', balance: 18000 },
          { id: 'acc_bank', name: 'Bank', nameUr: 'بینک', emoji: '🏦', balance: 0 },
        ],
      },
    };
  }

  state = {
    route: 'dashboard',
    routeParams: {},
    paymentModalOpen: false,
    paymentContext: null,
    receiptOpen: false,
    receiptData: null,
    customers: null,
    products: null,
    plans: null,
    newPlan: { customerId: '', productId: '', totalPrice: '', downPayment: '', months: 6, customMonths: '', installmentAmount: '', interestType: 'percent', interest: 12, interestAmount: '', startDate: this.todayStr(), graceDays: 0, lateFeeFlat: 0, lateFeePerDay: 0, imei: '', chassisNo: '', engineNo: '', serialNo: '', frequency: 'monthly', frequencyDays: 30, accountId: '' },
    paymentAmount: '',
    menuOpen: false,
    deletePlanModal: { open: false, planId: null, pinInput: '' },
    editPlanModal: { open: false, planId: null, pinInput: '', pinConfirmed: false, draftSchedule: [], draftImei: '', draftChassisNo: '', draftEngineNo: '', draftSerialNo: '', draftNotes: '' },
    editCustomerModal: { open: false },
    pinModal: { open: false, callback: null, error: '' },
    staffConfirm: null,
    pinModalInput: '',
    addCustomerOpen: false,
    newCustomer: {
      name: '', nameUr: '', phone: '', altPhone: '', cnic: '', dob: '',
      fatherName: '', occupation: '', monthlyIncome: '',
      address: '', city: '', area: '',
      guarantorName: '', guarantorPhone: '', guarantorCnic: '', guarantorRelation: '',
      notes: '', documents: [],
    },
    addCustomerStep: 1,
    planFilter: 'all',
    planPeriod: 'all',
    planCategory: '',
    lateFeePanel: null,
    reportMonthPanel: null,
    editProductModal: { open: false, id: null, name: '', nameUr: '', category: 'Mobile', price: '', stock: '', emoji: '📦' },
    addProductOpen: false,
    newProduct: { name: '', nameUr: '', category: 'Mobile', price: '', costPrice: '', stock: '', emoji: '📦' },
    settings: { graceDays: 0, lateFeeFlat: 0, lateFeePerDay: 0, maxLateFee: 0, businessName: '', ownerName: '', city: '', accounts: [{ id: 'acc_cash', name: 'Cash in Hand', nameUr: 'نقد', emoji: '💵', balance: 0 }, { id: 'acc_ep', name: 'EasyPaisa', nameUr: 'ایزی پیسہ', emoji: '📱', balance: 0 }, { id: 'acc_bank', name: 'Bank', nameUr: 'بینک', emoji: '🏦', balance: 0 }] },
    searchQuery: '',
    darkMode: false,
    pinLocked: false,
    enteredPin: '',
    savedPin: '',
    paymentAccountId: '',
    selectedAccountId: null,
    addAccountOpen: false,
    newAccount: { name: '', nameUr: '', emoji: '💰', balance: '' },
    syncStatus: 'loading', // 'loading' | 'synced' | 'syncing' | 'offline' | 'error'
    authUser: undefined, // undefined = checking, null = signed out
    loginUser: '',
    loginPassword: '',
    loginError: '',
    loginBusy: false,
    loginRemember: true,
    syncError: '',
    ledger: null,
    udpiEntries: null,
    ledgerModal: { open: false, type: 'expense', amount: '', accountId: '', category: '', note: '', date: this.todayStr(), editId: null },
    ledgerFilter: 'all',
    ledgerSection: 'expenses',
    catScope: 'month',
    dayBookSection: 'all',
    ledgerMonthFilter: '',
    ledgerSearch: '',
    recurringModal: { open: false, editId: null, type: 'expense', amount: '', accountId: '', category: '', note: '', day: 1 },
    udpiModal: { open: false, editId: null, direction: 'lent', amount: '', person: '', accountId: '', note: '', date: this.todayStr(), time: '', dueDate: '', category: '', photo: null },
    udharCategoryFilter: '',
    installmentAutoSending: false,
    installmentMenu: null,
    reportAccounts: null,
    udharPerson: null,
    udharSearch: '',
    udharSort: 'recent',
    udharTab: 'parties',
    udharDateFrom: '',
    udharDateTo: '',
    udharReminderQueue: [],
    udharReminderDismissed: false,
    waStatus: 'disconnected',
    waQR: null,
    waModal: false,
    waPolling: null,
    waBotEnabled: false,
    waBotLog: [],
    waReminding: false,
    stockFilter: 'all',
    invoices: [],
    invoiceModal: { open: false, person: '', items: [{ desc: '', qty: 1, price: '' }], note: '', date: this.todayStr() },
    invoiceView: null,
    dashKpiModal: null,
    dashKpiTab: 'due',
    ledgerDetailModal: null,
    udharStatementModal: null,
    staff: [],
    staffModal: { open: false, editId: null, name: '', phone: '', role: '', salary: '', joinDate: '' },
    staffView: null,
    staffLogins: null,
    auditTab: null,
    attendanceDate: this.todayStr(),
    salaryModal: { open: false, staffId: '', month: '', amount: '', advance: '', accountId: '', note: '' },
  };

  componentDidMount() {
    if (typeof window === 'undefined') return;

    const hostname = window.location.hostname;
    const pathname = window.location.pathname || '';
    const search = window.location.search || '';
    const hash = window.location.hash || '';
    // Demo mode: accessible via /demo route, ?demo=1, #demo, or demo hosts.
    // In demo mode, live client data and PIN lock are bypassed; sample data is loaded safely.
    const isDemoHost = (this.props && this.props.forceDemo) ||
      hostname.includes('demo') ||
      hostname.includes('aqsat-next') ||
      pathname === '/demo' ||
      pathname.startsWith('/demo') ||
      search.includes('demo') ||
      hash.includes('demo');
    if (isDemoHost) {
      this._isDemo = true;
      const demo = this._generateDemoData();
      this.setState({ ...demo, pinLocked: false, syncStatus: 'synced', route: 'dashboard' });
      return;
    }

    // Wipe old demo seed data
    try {
      const old = localStorage.getItem('aqsat_data');
      if (old) {
        const d = JSON.parse(old);
        if (d.customers && d.customers.some(c => /^c\d$/.test(c.id))) localStorage.removeItem('aqsat_data');
      }
    } catch(e) {}

    const dm  = localStorage.getItem('aqsat_dark') === '1';
    const pin = localStorage.getItem('aqsat_pin') || '';
    const udharHost = hostname.includes('udhar') || hostname.includes('hisaab');
    const forceUdhar = udharHost || window.location.hash === '#udharbook';
    // Username login already gates entry, so no separate PIN lock on startup.
    // (savedPin still guards sensitive actions via requirePin.)
    const startRoute = new URLSearchParams(search).get('r');
    const deep = ['devices', 'audit', 'recovery', 'automation', 'stock'].includes(startRoute) ? { route: startRoute } : {};
    if (startRoute) window.history.replaceState(null, '', '/');
    this.setState({ darkMode: dm, savedPin: pin, pinLocked: !!pin, ...deep, ...(forceUdhar ? { route: 'udharbook' } : {}) }, this.initAuth);
    const devKey = new URLSearchParams(search).get('devkey');
    if (devKey) { try { localStorage.setItem('aqsat_devkey', devKey); } catch (e) {} window.history.replaceState(null, '', '/'); }
    let savedKey = '';
    try { savedKey = localStorage.getItem('aqsat_devkey') || ''; } catch (e) {}
    fetch('/api/pin-skip', { headers: savedKey ? { 'x-pin-skip-key': savedKey } : {} }).then(r => r.json()).then(j => {
      if (!j.skip) return;
      this._pinSkip = this._pinUnlocked = true;
      this.setState({ pinLocked: false });
    }).catch(() => {});
    this._onVisibility = () => {
      // Realtime keeps an open tab current; only refetch after a real absence.
      if (document.visibilityState === 'hidden') { this._hiddenAt = Date.now(); this._beat(); return; }
      this._hbLast = Date.now();   // don't count time the tab spent hidden
      const ownerLock = this.state.savedPin && !this._pinSkip && !this._isStaff();
      if ((ownerLock || this._staffPinLen()) && this._hiddenAt && Date.now() - this._hiddenAt > 5 * 60000) { this._pinUnlocked = false; this.setState({ pinLocked: true, enteredPin: '', pinLockError: false }); }
      if (Date.now() - (this._hiddenAt || 0) > 60000) this._refetchCloud();
    };
    document.addEventListener('visibilitychange', this._onVisibility);

    // Offline is a normal state in a shop, not an error. Edits keep working
    // against localStorage; this just flushes them the moment we are back.
    this._onOnline = () => {
      if (!this.state.authUser) return;
      if (!this._syncChannel) { this.initSupabaseSync(); return; }
      this.setState({ syncStatus: 'syncing' });
      this._refetchCloud();
      if (this._pendingSync) this.pushToSupabase();
    };
    this._onOffline = () => this.setState({ syncStatus: 'offline' });
    window.addEventListener('online', this._onOnline);
    window.addEventListener('offline', this._onOffline);
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      this.setState({ syncStatus: 'offline' });
    }
    this._onKeydown = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        const el = document.getElementById('global-search-input');
        if (el) { el.focus(); el.select(); }
      }
    };
    window.addEventListener('keydown', this._onKeydown);
  }

  componentDidUpdate(_, prev) {
    if (typeof window === 'undefined' || this._isDemo) return;
    const { customers, products, plans, settings, ledger, udpiEntries, invoices, staff } = this.state;
    if (!customers) return;
    // Never push until we have actually loaded the cloud once. A device that
    // seeded an empty shop (e.g. a read that raced the login) must not sync that
    // emptiness up before it has seen the real data.
    if (!this._loadedCloud) return;
    if (this._fromCloud) { this._fromCloud = false; return; }
    if (customers !== prev.customers || products !== prev.products || plans !== prev.plans || settings !== prev.settings || ledger !== prev.ledger || udpiEntries !== prev.udpiEntries || invoices !== prev.invoices || staff !== prev.staff) {
      if (this._reverting) return;
      // A staff login with its own PIN confirms every change before it is saved;
      // cancelling puts everything back the way it was.
      if (this._staffPinLen()) {
        if (!this._heldFrom) this._heldFrom = { customers: prev.customers, products: prev.products, plans: prev.plans, settings: prev.settings, ledger: prev.ledger, udpiEntries: prev.udpiEntries, invoices: prev.invoices, staff: prev.staff };
        if (!this._holdAsk) {
          this._holdAsk = true;
          this.confirmStaffPin().then(ok => {
            const snap = this._heldFrom;
            this._holdAsk = false; this._heldFrom = null;
            if (ok) { clearTimeout(this._syncTimer); this._syncTimer = setTimeout(this.pushToSupabase, 300); return; }
            this._reverting = true;
            this.setState(snap, () => { this._reverting = false; });
          });
        }
        return;
      }
      clearTimeout(this._syncTimer);
      this._syncTimer = setTimeout(this.pushToSupabase, 1200);
    }
  }

  componentWillUnmount() {
    window.removeEventListener('message', this._onViewPdfRequest);
    if (this._syncChannel) supabase.removeChannel(this._syncChannel);
    if (this._authSub) this._authSub.unsubscribe();
    clearTimeout(this._syncTimer);
    if (this._onVisibility) document.removeEventListener('visibilitychange', this._onVisibility);
    if (this._onOnline) window.removeEventListener('online', this._onOnline);
    if (this._onOffline) window.removeEventListener('offline', this._onOffline);
    if (this._onKeydown) window.removeEventListener('keydown', this._onKeydown);
    if (this._hbTimer) { clearInterval(this._hbTimer); this._hbTimer = null; }
  }

  initAuth = async () => {
    this._authSub = supabase.auth.onAuthStateChange((event) => {
      if (event === 'SIGNED_OUT') this._clearSession();
    }).data.subscription;
    const { data: { session }, error } = await getSessionSafe();
    if (session) { this.startSession(session.user); return; }
    // Stored session whose token refresh failed offline: keep working from the
    // local copy; the client refreshes the token and sync resumes once online.
    if (error && localStorage.getItem('aqsat_data')) { this.startSession({ offline: true }); return; }
    // Prefill a login saved on this device.
    let saved = null; try { saved = JSON.parse(localStorage.getItem('aqsat_login') || 'null'); if (saved && saved.p) { delete saved.p; localStorage.setItem('aqsat_login', JSON.stringify(saved)); } } catch (e) {}
    // A link the owner sent (?u=username) fills in the username.
    const linkUser = new URLSearchParams(window.location.search).get('u');
    if (linkUser && (!saved || saved.u.toLowerCase() !== linkUser.toLowerCase())) saved = { u: linkUser, p: '', link: true };
    this.setState({ authUser: null, loginUser: (saved && saved.u) || '', loginPassword: (saved && saved.p) || '', loginRemember: !!saved && !saved.link });
  };

  // Supabase needs an email + a 6+ char password. We present a username and let
  // short shop passwords through by mapping both behind the scenes.
  _loginEmail = (u) => { const s = (u || '').trim().toLowerCase(); return s.includes('@') ? s : s + '@aqsaat.local'; };
  _loginPass = (p) => p + '.Aqsat9';

  startSession = (user) => {
    this.setState({ authUser: user }, () => this.initSupabaseSync());
    this._startHeartbeat();
    this.apiFetch('/api/staff/me').then(r => {
      // The server no longer accepts this login (signed out elsewhere, password changed,
      // disabled): back to the login screen instead of an app that can't save.
      if (r.status === 401) { supabase.auth.signOut({ scope: 'local' }); return null; }
      return r.ok ? r.json() : null;
    }).then(me => {
      // Agents have no access to the shop data; their app is the field list.
      if (me && me.role === 'agent') { window.location.href = '/recovery'; return; }
      if (!me) return;
      this.setState({ me, ...(me.role !== 'owner' ? { pinLocked: !!me.pinLen, enteredPin: '', pinLockError: false } : {}) }, () => {
        if (this.canRoute(this.state.route)) return;
        const first = this.firstModule();
        if (first) this.setState({ route: first });
      });
    }).catch(() => {});
    this.apiFetch('/api/whatsapp-status').then(r => r.json()).then(d => this.setState({ waStatus: d.status || 'disconnected' })).catch(() => {});
  };

  signIn = async () => {
    const { loginUser, loginPassword, loginRemember } = this.state;
    if (!loginUser.trim() || !loginPassword) { this.setState({ loginError: 'Enter username and password / یوزر نیم اور پاس ورڈ درج کریں' }); return; }
    this.setState({ loginBusy: true, loginError: '' });
    const { data, error } = await supabase.auth.signInWithPassword({ email: this._loginEmail(loginUser), password: this._loginPass(loginPassword) });
    if (error) { this.setState({ loginBusy: false, loginError: 'Wrong username or password / غلط یوزر نیم یا پاس ورڈ' }); return; }
    try {
      if (loginRemember) localStorage.setItem('aqsat_login', JSON.stringify({ u: loginUser.trim() }));
      else localStorage.removeItem('aqsat_login');
    } catch (e) {}
    this.setState({ loginBusy: false });
    this.startSession(data.user);
  };

  // Active-time tracking. One beat a minute while the tab is in front reports the
  // seconds since the last beat; the server caps each one, so a hidden/asleep tab
  // can't inflate the total. Demo mode and agents (own app) are not tracked.
  _startHeartbeat = () => {
    if (this._isDemo || this._hbTimer) return;
    this._hbLast = Date.now();
    this._hbTimer = setInterval(() => this._beat(), 60000);
  };
  _beat = () => {
    if (this._isDemo || !this.state.authUser || !this._hbLast) return;
    if (typeof document !== 'undefined' && document.visibilityState !== 'visible') return;
    if (typeof navigator !== 'undefined' && navigator.onLine === false) return;
    const seconds = Math.round((Date.now() - this._hbLast) / 1000);
    this._hbLast = Date.now();
    if (seconds <= 0) return;
    this.apiFetch('/api/staff/heartbeat', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ seconds }) }).catch(() => {});
  };

  signOut = async () => {
    const warn = this._pendingSync ? '\n\n⚠️ Some changes have not synced yet and will be lost.' : '';
    if (!confirm('Sign out of this device?' + warn + '\nاس ڈیوائس سے سائن آؤٹ کریں؟')) return;
    await supabase.auth.signOut({ scope: 'local' });
  };

  _clearSession = () => {
    if (this._syncChannel) { supabase.removeChannel(this._syncChannel); this._syncChannel = null; }
    clearTimeout(this._syncTimer);
    this._syncSnapshot = null;
    this._pendingSync = false;
    localStorage.removeItem('aqsat_data');
    localStorage.removeItem('aqsat_pin');
    this.setState({ authUser: null, customers: null, products: null, plans: null, ledger: null, udpiEntries: null, invoices: [], staff: [], savedPin: '', pinLocked: false, me: null });
  };

  _isSalesman = () => !!(this.state.me && this.state.me.role === 'salesman');
  // Staff logins see only the modules the owner ticked; the owner (or no role info yet) sees all.
  canUse = (key) => { const me = this.state.me; return !me || !me.modules || me.modules.includes(key); };
  // The PIN guards the owner's login. Staff logins skip the lock screen; a salesman still
  // needs the owner to type it for owner-only actions, a partner goes by their ticks.
  _isStaff = () => !!(this.state.me && this.state.me.role !== 'owner');
  // A staff login with its own PIN is locked like the owner's, but checked on the server.
  _staffPinLen = () => (this._isStaff() && this.state.me.pinLen) || 0;
  _pinLength = () => this._staffPinLen() || (this.state.savedPin || '').length || 4;
  confirmStaffPin = () => {
    if (!this._staffPinLen()) return Promise.resolve(true);
    if (this._confirmWait) return this._confirmWait;
    this._confirmWait = new Promise(resolve => this.setState({ staffConfirm: { input: '', error: '', busy: false, resolve } }));
    this._confirmWait.then(() => { this._confirmWait = null; });
    return this._confirmWait;
  };
  _endStaffConfirm = (ok) => { const sc = this.state.staffConfirm; this.setState({ staffConfirm: null }); if (sc) sc.resolve(ok); };
  _checkStaffConfirm = async () => {
    const sc = this.state.staffConfirm;
    this.setState({ staffConfirm: { ...sc, busy: true } });
    try {
      const r = await this.apiFetch('/api/staff/pin', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ pin: sc.input }) });
      const j = await r.json().catch(() => ({}));
      if (r.ok) { this._endStaffConfirm(true); return; }
      this.setState({ staffConfirm: { ...this.state.staffConfirm, input: '', busy: false, error: r.status === 429 || j.left === 0 ? j.error : j.left ? `Wrong PIN · ${j.left} tries left` : 'Wrong PIN / غلط PIN' } });
    } catch (e) { this.setState({ staffConfirm: { ...this.state.staffConfirm, input: '', busy: false, error: 'No internet — try again' } }); }
  };
  staffConfirmKey = (k) => {
    this.setState(s => {
      const sc = s.staffConfirm;
      if (!sc || sc.busy) return null;
      if (k === 'del') return { staffConfirm: { ...sc, input: sc.input.slice(0, -1) } };
      return { staffConfirm: { ...sc, input: (sc.input + k).slice(0, 6), error: '' } };
    }, () => {
      const sc = this.state.staffConfirm;
      if (k === 'del' || !sc || sc.busy || this._checkingPin || sc.input.length !== this._staffPinLen()) return;
      this._checkingPin = true;
      setTimeout(() => { this._checkingPin = false; this._checkStaffConfirm(); }, 150);
    });
  };
  // The add-on panels' API, with the same PIN check on anything that changes data.
  staffApi = async (path, opts = {}) => {
    if (opts.method && opts.method !== 'GET' && !(await this.confirmStaffPin())) throw new Error('Cancelled — PIN not entered');
    return this.apiJson(path, opts);
  };
  firstModule = () => MODULE_KEYS.find(this.canUse);
  // Staff and the activity log share one page.
  canRoute = (r) => (r === 'audit' || r === 'staff') ? (this.canUse('staff') || this.canUse('audit')) : this.canUse(moduleOfRoute(r));
  _isOwner = () => !this.state.me || this.state.me.role === 'owner';
  loadStaffLogins = () => {
    if (!this._isOwner()) return;
    this.apiJson('/api/staff').then(j => this.setState({ staffLogins: j.staff || [] })).catch(() => this.setState({ staffLogins: [] }));
  };
  _loginOf = (staffId) => (this.state.staffLogins || []).find(l => l.staff_id === staffId);
  staffPost = (body) => this.apiJson('/api/staff', { method: 'POST', body });

  // Report what a save changed. The server takes the actor from the login token.
  _postAudit = (before, after) => {
    try {
      const entries = diffShop(before, after);
      if (entries.length) this.apiFetch('/api/audit', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ entries }) }).catch(() => {});
    } catch (e) {}
  };

  apiJson = async (path, { method = 'GET', body } = {}) => {
    const r = await this.apiFetch(path, { method, headers: { 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(j.error || 'Request failed (' + r.status + ')');
    return j;
  };

  apiFetch = async (url, opts = {}) => {
    const { data: { session } } = await getSessionSafe();
    const headers = { ...(opts.headers || {}) };
    if (session) headers.Authorization = 'Bearer ' + session.access_token;
    return fetch(url, { ...opts, headers });
  };

  // iPhone Safari caps localStorage at ~5MB; a full shop blob can exceed it and
  // the throw used to leave the app on "Loading…" forever. The cloud is the
  // source of truth, so a failed local cache write is non-fatal.
  _saveLocal = (obj) => {
    try { localStorage.setItem('aqsat_data', JSON.stringify(obj)); }
    catch (e) { try { localStorage.removeItem('aqsat_data'); } catch (e2) {} }
  };

  _applyCloudData = (d) => {
    this._fromCloud = true;
    this._loadedCloud = true;
    const rawLocal = this.state.customers ? { customers: this.state.customers, products: this.state.products, plans: this.state.plans, settings: this.state.settings, ledger: this.state.ledger || [], udpiEntries: this.state.udpiEntries || [], invoices: this.state.invoices || [], staff: this.state.staff || [] } : null;
    // Stamp any local edits that haven't been pushed yet so they beat the incoming
    // cloud copy in the merge — without this, a real-time event arriving before the
    // 1.2s push timer fires reverts the user's last edit.
    const local = rawLocal ? this._stampLocalChanges(rawLocal) : null;
    const merged = local ? this._mergeData(local, d) : { customers: d.customers || [], products: d.products || [], plans: d.plans || [], settings: d.settings || this.state.settings, ledger: d.ledger || [], udpiEntries: d.udpiEntries || [], invoices: d.invoices || [], staff: d.staff || [] };
    const settings = merged.settings || this.state.settings;
    if (!settings.accounts || !settings.accounts.length) {
      settings.accounts = [{ id: 'acc_cash', name: 'Cash in Hand', nameUr: 'نقد', emoji: '💵', balance: 0 }, { id: 'acc_ep', name: 'EasyPaisa', nameUr: 'ایزی پیسہ', emoji: '📱', balance: 0 }, { id: 'acc_bank', name: 'Bank', nameUr: 'بینک', emoji: '🏦', balance: 0 }];
    }
    const cloudPin = settings.pin || '';
    if (cloudPin) { localStorage.setItem('aqsat_pin', cloudPin); }
    const payload = { customers: merged.customers, products: merged.products, plans: merged.plans, settings, ledger: merged.ledger || [], udpiEntries: merged.udpiEntries || [], invoices: merged.invoices || [], staff: merged.staff || [], syncStatus: 'synced' };
    if (cloudPin) { payload.savedPin = cloudPin; if (!this._pinUnlocked && !this._isStaff()) payload.pinLocked = true; }
    this._saveLocal(merged);
    this._syncSnapshot = this._snapshotOf(merged);
    this.setState(payload, () => { this.processRecurring(); this._pushIfAhead(merged, d); });
  };

  _loadLocalInto = (extra = {}) => {
    let localData = null;
    try { const raw = localStorage.getItem('aqsat_data'); if (raw) localData = JSON.parse(raw); } catch (e) {}
    if (localData && localData.customers) {
      if (!this._syncSnapshot) this._syncSnapshot = this._snapshotOf(localData);
      this.setState({ customers: localData.customers || [], products: localData.products || [], plans: localData.plans || [], settings: localData.settings || this.state.settings, ledger: localData.ledger || [], udpiEntries: localData.udpiEntries || [], invoices: localData.invoices || [], staff: localData.staff || [], ...extra });
      return (localData.plans?.length || 0) + (localData.customers?.length || 0);
    }
    return 0;
  };

  initSupabaseSync = async () => {
    this.setState({ syncStatus: 'loading' });
    // Attach the auth session before reading — a read that races ahead of the
    // token gets 0 rows under RLS, which used to look like "cloud is empty".
    try { await getSessionSafe(); } catch (e) {}

    // Read with a few retries so a transient/racey failure is not mistaken for an
    // empty shop. Returns {ok, data} on a real answer, {ok:false} on give-up.
    const readShops = async () => {
      for (let i = 0; i < 4; i++) {
        try {
          const { data, error } = await supabase.from('shops').select('data').eq('id', SHOP_ID).maybeSingle();
          if (!error) return { ok: true, data };
        } catch (e) {}
        await new Promise(r => setTimeout(r, 500 * (i + 1)));
      }
      return { ok: false };
    };

    let res;
    try {
      res = await Promise.race([readShops(), new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), 16000))]);
    } catch (e) { res = { ok: false }; }

    if (res.ok) {
      const d = res.data && res.data.data;
      const cloudCount = (d?.plans?.length || 0) + (d?.customers?.length || 0);
      if (cloudCount > 0) {
        this._applyCloudData(d);          // real cloud data wins
      } else {
        // Cloud genuinely has no rows. Recover a local copy if there is one,
        // otherwise start a fresh empty shop. Safe to push from here on.
        this._loadedCloud = true;
        const localCount = this._loadLocalInto({ syncStatus: 'synced' });
        if (localCount > 0) this.pushToSupabase();
        else { this.seed(); this.setState({ syncStatus: 'synced' }); }
      }
    } else {
      // Could not reach the cloud. Show the local copy if present, but DO NOT
      // seed-empty and DO NOT allow a push (_loadedCloud stays false), then retry
      // — this is what stops a fresh phone from displaying, or syncing, an empty shop.
      const localCount = this._loadLocalInto();
      if (!localCount) this.setState({ customers: [], products: [], plans: [], ledger: [], udpiEntries: [] });
      this.setState({ syncStatus: 'offline', syncError: 'Could not load shop data. Retrying…' });
      clearTimeout(this._loadRetry);
      this._loadRetry = setTimeout(() => { if (!this._loadedCloud) this.initSupabaseSync(); }, 4000);
      return;
    }

    // Real-time: any change on any device arrives here instantly
    if (this._syncChannel) { try { supabase.removeChannel(this._syncChannel); } catch (e) {} }
    this._syncChannel = supabase
      .channel('shop-' + SHOP_ID)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'shops', filter: `id=eq.${SHOP_ID}` }, (payload) => {
        const d = payload.new?.data;
        // Our own save echoing back: already merged locally, skip the full re-merge.
        const at = payload.new?.updated_at;
        if (at && this._lastWriteAt && Date.parse(at) === this._lastWriteAt) return;
        if (d) this._applyCloudData(d);
      })
      .subscribe();
  };

  _refetchCloud = async () => {
    if (this._refetching) return;
    this._refetching = true;
    try {
      const { data } = await supabase.from('shops').select('data').eq('id', SHOP_ID).single();
      if (data?.data) {
        // Stamp any local edits that haven't been pushed yet before merging,
        // so a tab-switch or reconnect never reverts in-flight changes.
        const rawLocal = this.state.customers ? { customers: this.state.customers, products: this.state.products, plans: this.state.plans, settings: this.state.settings, ledger: this.state.ledger || [], udpiEntries: this.state.udpiEntries || [], invoices: this.state.invoices || [], staff: this.state.staff || [] } : null;
        const stamped = rawLocal ? this._stampLocalChanges(rawLocal) : null;
        const merged = stamped ? this._mergeData(stamped, data.data) : this._mergeData(this.state, data.data);
        this._fromCloud = true;
        this._saveLocal(merged);
        this._syncSnapshot = this._snapshotOf(merged);
        const cloudPin = (merged.settings || {}).pin || '';
        if (cloudPin) localStorage.setItem('aqsat_pin', cloudPin);
        this.setState({ customers: merged.customers, products: merged.products, plans: merged.plans, settings: merged.settings, ledger: merged.ledger || [], udpiEntries: merged.udpiEntries || [], invoices: merged.invoices || [], staff: merged.staff || [], syncStatus: 'synced', ...(cloudPin ? { savedPin: cloudPin } : {}) }, () => this._pushIfAhead(merged, data.data));
      }
    } catch(e) {}
    this._refetching = false;
  };

  _collections = ['customers', 'products', 'plans', 'ledger', 'udpiEntries', 'invoices', 'staff'];

  // After merging a cloud copy, rows where this device is ahead (newer edit, or a
  // row the cloud lost to another device's overwrite) would otherwise sit unsynced
  // until the next local edit. Push them now.
  _pushIfAhead = (merged, cloud) => {
    if (!this._loadedCloud || !cloud) return;
    const ahead = this._collections.some(k => {
      const c = new Map((cloud[k] || []).filter(r => r && r.id).map(r => [r.id, r]));
      return (merged[k] || []).some(r => r && r.id && (!c.has(r.id) || (r.updatedAt || '') > (c.get(r.id).updatedAt || '')));
    });
    if (ahead) { clearTimeout(this._syncTimer); this._syncTimer = setTimeout(this.pushToSupabase, 1200); }
  };

  // Signature of every row as last seen in sync, so we can tell which rows this
  // device actually edited rather than assuming all of them are fresh.
  _snapshotOf = (data) => {
    const snap = {};
    this._collections.forEach(k => {
      const m = {};
      (data[k] || []).forEach(r => {
        if (!r || !r.id) return;
        const { updatedAt, ...rest } = r;
        m[r.id] = JSON.stringify(rest);
      });
      snap[k] = m;
    });
    return snap;
  };

  // Stamp only rows this device changed since the last sync. Untouched rows keep
  // whatever timestamp they arrived with, so they never beat another device's edit.
  _stampLocalChanges = (data) => {
    const snap = this._syncSnapshot;
    // With no baseline we cannot tell edited rows from untouched ones. Stamping
    // everything would mark this whole device fresh and let it win over the
    // cloud — the exact bug being fixed — so stamp nothing until we have one.
    if (!snap) return data;
    const now = new Date().toISOString();
    const out = { ...data };
    this._collections.forEach(k => {
      out[k] = (data[k] || []).map(r => {
        if (!r || !r.id) return r;
        const { updatedAt, ...rest } = r;
        if (snap && snap[k] && snap[k][r.id] === JSON.stringify(rest)) return r;
        return { ...r, updatedAt: now };
      });
    });
    return out;
  };

  _mergeData = (local, cloud) => {
    // Newer edit wins. If only one side carries a timestamp it is the one that has
    // been written since stamping shipped, so it is the fresher of the two.
    const pickNewer = (mine, theirs) => {
      const a = mine && mine.updatedAt, b = theirs && theirs.updatedAt;
      if (a && b) return a >= b ? mine : theirs;
      if (a) return mine;
      if (b) return theirs;
      return mine;
    };
    const mergeArr = (localArr, cloudArr) => {
      const map = new Map();
      (cloudArr || []).forEach(item => { if (item && item.id) map.set(item.id, item); });
      (localArr || []).forEach(item => {
        if (!item || !item.id) return;
        const other = map.get(item.id);
        map.set(item.id, other ? pickNewer(item, other) : item);
      });
      return Array.from(map.values());
    };
    return {
      customers: mergeArr(local.customers, cloud.customers),
      products: mergeArr(local.products, cloud.products),
      plans: mergeArr(local.plans, cloud.plans),
      settings: (() => {
        // For string fields, a blank local value should never overwrite a real cloud
        // value — the blank comes from the initial React state, not a user edit.
        const c = cloud.settings || {}, l = local.settings || {};
        const merged = { ...c, ...l };
        // Settings blocks written from other pages/servers carry their own
        // updatedAt; the newer copy wins instead of whichever device pushed last.
        Object.keys(c).forEach(k => {
          const cv = c[k], lv = l[k];
          if (cv && typeof cv === 'object' && !Array.isArray(cv) && cv.updatedAt && (!lv || !lv.updatedAt || cv.updatedAt > lv.updatedAt)) merged[k] = cv;
        });
        // By id, so an account the server adds (online payments) survives a push
        // from a device that loaded before it existed.
        if (l.accounts || c.accounts) merged.accounts = mergeArr(l.accounts, c.accounts);
        if ((c.pinAt || '') > (l.pinAt || '')) { merged.pin = c.pin; merged.pinAt = c.pinAt; }
        ['businessName', 'ownerName', 'city'].forEach(k => {
          if (!(l[k] || '').trim() && (c[k] || '').trim()) merged[k] = c[k];
        });
        return merged;
      })(),
      ledger: mergeArr(local.ledger, cloud.ledger),
      udpiEntries: mergeArr(local.udpiEntries, cloud.udpiEntries),
      invoices: mergeArr(local.invoices, cloud.invoices),
      staff: mergeArr(local.staff, cloud.staff),
    };
  };

  pushToSupabase = async () => {
    const { customers, products, plans, settings, ledger, udpiEntries, invoices, staff } = this.state;
    if (!customers) return;
    // Guard: a device that never loaded the cloud must not write to it (prevents a
    // fresh/empty device from pushing emptiness over the real shop).
    if (!this._loadedCloud) return;
    const localData = { customers, products, plans, settings, ledger: ledger || [], udpiEntries: udpiEntries || [], invoices: invoices || [], staff: staff || [] };
    // No connection: keep the work safely on the device and wait for 'online'.
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      this._saveLocal(localData);
      this._pendingSync = true;
      this.setState({ syncStatus: 'offline' });
      return;
    }
    if (this._pushing) { this._pushAgain = true; return; }
    this._pushing = true;
    this.setState({ syncStatus: 'syncing' });
    try {
      const stamped = this._stampLocalChanges(localData);
      let merged = null;
      let cloudBefore = null;
      // Compare-and-swap on updated_at: the write only lands if nobody else wrote
      // since our read. Otherwise re-read, re-merge and retry, so two devices (or
      // a server endpoint) saving at once never silently drop each other's rows.
      for (let attempt = 0; attempt < 4 && !merged; attempt++) {
        const { data: cloud, error: readErr } = await supabase.from('shops').select('data, updated_at').eq('id', SHOP_ID).maybeSingle();
        // If the read failed we do not know what is up there. Writing anyway would
        // replace the cloud with this device's copy and destroy every row it has
        // not seen, so abort and let the next push retry.
        if (readErr) throw new Error(readErr.message || 'sync read failed');
        const candidate = cloud?.data ? this._mergeData(stamped, cloud.data) : stamped;
        const ts = new Date().toISOString();
        if (!cloud) {
          const { error } = await supabase.from('shops').insert({ id: SHOP_ID, data: candidate, updated_at: ts });
          if (error) throw new Error(error.message || 'sync write failed');
          merged = candidate;
        } else {
          const { data: rows, error } = await supabase.from('shops').update({ data: candidate, updated_at: ts })
            .eq('id', SHOP_ID).eq('updated_at', cloud.updated_at).select('id');
          if (error) throw new Error(error.message || 'sync write failed');
          if (rows && rows.length) { merged = candidate; cloudBefore = cloud.data; this._lastWriteAt = Date.parse(ts); }
        }
      }
      if (!merged) throw new Error('busy — another device kept saving; will retry');
      if (cloudBefore) this._postAudit(cloudBefore, merged);
      this._saveLocal(merged);
      this._pendingSync = false;
      this._syncSnapshot = this._snapshotOf(merged);
      this._flushPokes();
      // Edits made while this push was in flight are not in `merged`; keep them
      // (they differ from the snapshot, so the next push stamps and sends them).
      const cur = this.state;
      const out = { ...merged };
      let editedDuringPush = false;
      this._collections.forEach(k => {
        const before = new Map((localData[k] || []).filter(r => r && r.id).map(r => [r.id, r]));
        const changed = (cur[k] || []).filter(r => r && r.id && before.get(r.id) !== r);
        if (!changed.length) return;
        editedDuringPush = true;
        const m = new Map((merged[k] || []).map(r => [r.id, r]));
        changed.forEach(r => m.set(r.id, r));
        out[k] = Array.from(m.values());
      });
      if (cur.settings !== localData.settings) { editedDuringPush = true; out.settings = { ...merged.settings, ...cur.settings }; }
      this._fromCloud = true;
      this.setState({ customers: out.customers, products: out.products, plans: out.plans, settings: out.settings, ledger: out.ledger || [], udpiEntries: out.udpiEntries || [], invoices: out.invoices || [], staff: out.staff || [], syncStatus: editedDuringPush ? 'syncing' : 'synced' });
      if (editedDuringPush) this._pushAgain = true;
    } catch(e) {
      // Keep the full local copy — every collection, udpiEntries included — and
      // push nothing. A partial object here used to wipe the whole Udhar Book.
      this._saveLocal(localData);
      this._pendingSync = true;
      const off = typeof navigator !== 'undefined' && navigator.onLine === false;
      this.setState({ syncStatus: off ? 'offline' : 'error', syncError: off ? '' : ((e && e.message) || 'sync failed') });
      if (!off) { clearTimeout(this._syncTimer); this._syncTimer = setTimeout(this.pushToSupabase, 10000); }
    } finally {
      this._pushing = false;
      if (this._pushAgain) {
        this._pushAgain = false;
        clearTimeout(this._syncTimer);
        this._syncTimer = setTimeout(this.pushToSupabase, 300);
      }
    }
  };

  seed() {
    this.setState({ customers: [], products: [], plans: [], ledger: [], udpiEntries: [] });
  }

  resetAllData = () => {
    const rp = this.state.settings.resetPin || '';
    if (!rp) { alert('Set a 6-digit Reset PIN in Settings first.\nپہلے سیٹنگز میں 6 ہندسوں کا ری سیٹ PIN مقرر کریں۔'); return; }
    this.requireResetPin(() => {
      if (!confirm('⚠️ FINAL WARNING\nThis will permanently delete ALL customers, products, and plans.\n\nیہ تمام گاہکوں، پروڈکٹس اور پلانز کو مستقل طور پر ڈیلیٹ کر دے گا۔')) return;
      const del = arr => (arr || []).map(r => ({ ...r, _deleted: true }));
      const { customers, products, plans, ledger, udpiEntries } = this.state;
      this.setState({ customers: del(customers), products: del(products), plans: del(plans), ledger: del(ledger), udpiEntries: del(udpiEntries), route: 'dashboard' });
    });
  };
  requireResetPin = (action) => {
    const rp = this.state.settings.resetPin || '';
    if (!rp) { action(); return; }
    this.setState({ pinModal: { open: true, callback: action, error: '', isResetPin: true }, pinModalInput: '' });
  };

  computeLateFee(installment, plan) {
    if (installment.paid) return 0;
    const rules = plan.lateFee || this.state.settings;
    const daysLate = -this.dayDiff(installment.dueDate) - (rules.graceDays || 0);
    if (daysLate <= 0) return 0;
    const fee = (rules.lateFeeFlat || 0) + daysLate * (rules.lateFeePerDay || 0);
    return Math.min(fee, rules.maxLateFee || Infinity);
  }

  fmtPKR(n) {
    if (n == null || isNaN(n)) return 'Rs 0';
    return 'Rs ' + Math.round(n).toLocaleString('en-PK');
  }
  fmtDate(d) {
    if (!d) return '';
    return new Date(d).toLocaleDateString('en-PK', { day: '2-digit', month: 'short', year: 'numeric' });
  }
  daysBetween(a, b) {
    return Math.round((new Date(b) - new Date(a)) / 86400000);
  }
  today() { return new Date(); }
  // Local calendar date as 'YYYY-MM-DD' (matches how schedule dueDates are stored).
  todayStr() {
    const d = new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }
  _localDateStr(d) {
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }
  // Whole-day difference from today to a 'YYYY-MM-DD' date (negative = overdue, 0 = due today).
  dayDiff(dueStr) {
    if (!dueStr) return 0;
    const t = new Date(this.todayStr() + 'T00:00:00');
    const d = new Date(String(dueStr).slice(0, 10) + 'T00:00:00');
    return Math.round((d - t) / 86400000);
  }
  activeCustomers() { return (this.state.customers || []).filter(c => !c._deleted); }
  activeProducts() { return (this.state.products || []).filter(p => !p._deleted); }
  activePlans() { return (this.state.plans || []).filter(p => !p._deleted); }
  getAccounts() { return (this.state.settings.accounts || []).filter(a => !a._deleted); }
  accountBalance(accId) {
    return this.accExpenseBal(accId) + this.accPlanBal(accId) + this.accUdharBal(accId);
  }
  // Item-type buckets. 'Bike' is legacy data for the same thing as 'Motorcycle',
  // so both are accepted here or those products lose their vehicle fields.
  _builtinProductCats = ['Mobile', 'Tablet', 'Laptop', 'Television', 'Refrigerator',
    'Deep Freezer', 'Washing Machine', 'Air Conditioner', 'Water Dispenser', 'Microwave Oven',
    'Juicer / Blender', 'Fan', 'Iron', 'Geyser', 'Sewing Machine', 'Generator / UPS',
    'Appliance', 'Car', 'Motorcycle', 'Other'];

  // Built-ins plus anything the shop has already typed, so a category added once
  // stays available for the next product.
  getProductCats() {
    const known = new Set(this._builtinProductCats);
    const custom = [];
    (this.state.products || []).forEach(pr => {
      if (pr._deleted || !pr.category || known.has(pr.category)) return;
      custom.push(pr.category);
    });
    return [...this._builtinProductCats, ...[...new Set(custom)].sort()];
  }

  // Category picker. Choosing the trailing "add new" entry turns the dropdown
  // into a text box so the shop can name its own.
  productCatField(value, onChange, style) {
    const h = this.h;
    if (value === '__add__') {
      const save = v => onChange((v || '').trim());
      return h('div', { style: { display: 'flex', gap: 6 } },
        h('input', { autoFocus: true, type: 'text', placeholder: 'New category name…', maxLength: 40,
          style: { ...style, flex: 1 },
          onKeyDown: e => { if (e.key === 'Enter') { e.preventDefault(); save(e.target.value); } else if (e.key === 'Escape') onChange('Other'); },
          onBlur: e => save(e.target.value || 'Other') }),
        h('button', { type: 'button', onClick: () => onChange('Other'), style: { padding: '6px 10px', borderRadius: 8, background: '#f4f1e6', fontSize: 11, fontWeight: 600, color: '#7a7663' } }, '✕'),
      );
    }
    const cats = this.getProductCats();
    const opts = value && !cats.includes(value) ? [...cats, value] : cats;
    return h('select', { value: value, onChange: e => onChange(e.target.value), style },
      ...opts.map(c => h('option', { key: c, value: c }, c)),
      h('option', { value: '__add__' }, '➕ Add new category…'),
    );
  }

  _phoneCats = ['Mobile', 'Tablet', 'Laptop'];
  _electricalCats = ['Television', 'Refrigerator', 'Deep Freezer', 'Washing Machine',
    'Air Conditioner', 'Water Dispenser', 'Microwave Oven', 'Juicer / Blender', 'Fan',
    'Iron', 'Geyser', 'Sewing Machine', 'Generator / UPS', 'Appliance'];
  // 'Bike' is legacy data for the same thing as 'Motorcycle'; both are accepted
  // or those products silently lose their vehicle fields.
  _vehicleCats = ['Car', 'Motorcycle', 'Bike'];
  isPhoneCat(cat) { return this._phoneCats.includes(cat); }
  // Not a phone and not a vehicle: identified by a serial number. Written as a
  // fallback rather than a list so a category the shop invents still gets a field.
  isElectricalCat(cat) { return !!cat && !this.isPhoneCat(cat) && !this.isVehicleCat(cat); }
  isVehicleCat(cat) { return this._vehicleCats.includes(cat); }

  _isPlanLedgerEntry(le) {
    return le && (le.category === 'Product Cost' || le.category === 'Down Payment');
  }
  accExpenseBal(accId) {
    const acc = this.getAccounts().find(a => a.id === accId);
    const base = acc ? (parseFloat(acc.balance) || 0) : 0;
    return base + (this.state.ledger || []).filter(le => !le._deleted && le.accountId === accId && !le.udpiRef && le.category !== 'Udhar' && le.category !== 'Udhar Return' && !this._isPlanLedgerEntry(le))
      .reduce((sum, le) => sum + (le.type === 'income' ? le.amount : -le.amount), 0);
  }
  accPlanBal(accId) {
    const fromInstallments = this.activePlans().reduce((sum, pl) => {
      return sum + (pl.schedule || []).filter(s => s.paid && s.accountId === accId)
        .reduce((a, s) => a + (s.amountPaid || s.amount || 0), 0);
    }, 0);
    const fromLedger = (this.state.ledger || []).filter(le => !le._deleted && le.accountId === accId && this._isPlanLedgerEntry(le))
      .reduce((sum, le) => sum + (le.type === 'income' ? le.amount : -le.amount), 0);
    return fromInstallments + fromLedger;
  }
  accUdharBal(accId) {
    return this.activeUdpiEntries().filter(u => u.accountId === accId)
      .reduce((sum, u) => {
        if (u.returned) return sum;
        return sum + (u.direction === 'borrowed' ? u.amount : -u.amount);
      }, 0);
  }
  activeLedger() { return (this.state.ledger || []).filter(le => !le._deleted); }
  ledgerCategories() {
    return {
      income: [
        { emoji: '💵', name: 'Sales', nameUr: 'فروخت' },
        { emoji: '🔧', name: 'Repair', nameUr: 'مرمت' },
        { emoji: '📦', name: 'Wholesale', nameUr: 'تھوک' },
        { emoji: '🤝', name: 'Commission', nameUr: 'کمیشن' },
        { emoji: '💡', name: 'Other Income', nameUr: 'دیگر آمدنی' },
      ],
      expense: [
        { emoji: '🏠', name: 'Rent', nameUr: 'کرایہ' },
        { emoji: '⚡', name: 'Electricity', nameUr: 'بجلی' },
        { emoji: '🚗', name: 'Transport', nameUr: 'سفر' },
        { emoji: '🍔', name: 'Food', nameUr: 'کھانا' },
        { emoji: '🛒', name: 'Supplies', nameUr: 'سامان' },
        { emoji: '💵', name: 'Salary', nameUr: 'تنخواہ' },
        { emoji: '📱', name: 'Phone/Internet', nameUr: 'فون/انٹرنیٹ' },
        { emoji: '🏥', name: 'Health', nameUr: 'صحت' },
        { emoji: '💡', name: 'Other Expense', nameUr: 'دیگر خرچ' },
      ],
    };
  }

  // Categories the app creates itself — never offered as user-pickable options.
  _reservedCategories = ['Product Cost', 'Down Payment', 'Udhar', 'Udhar Return'];
  // Built-in categories plus any custom ones the user has typed before, so a
  // category added once stays available for future entries.
  getCategoryList(type) {
    const builtin = type === 'income' ? this.ledgerCategories().income : this.ledgerCategories().expense;
    const known = new Set([...builtin.map(c => c.name), ...this._reservedCategories]);
    const custom = [];
    (this.state.ledger || []).forEach(le => {
      if (le._deleted || le.type !== type || !le.category || known.has(le.category)) return;
      custom.push(le.category);
    });
    this.getRecurring().forEach(r => {
      if (r.type !== type || !r.category || known.has(r.category)) return;
      custom.push(r.category);
    });
    return [...builtin, ...[...new Set(custom)].sort().map(name => ({ emoji: '🏷️', name, nameUr: '' }))];
  }
  categoryEmojiMap() {
    const map = {};
    [...this.getCategoryList('income'), ...this.getCategoryList('expense')].forEach(c => { map[c.name] = c.emoji; });
    return map;
  }
  // Category chips shared by the ledger and recurring modals. Selecting the
  // trailing "Add" chip swaps the row for a free-text field.
  categoryPicker(m, setM) {
    const h = this.h;
    const accent = m.type === 'income' ? '#0f6b4b' : '#b91c1c';
    const activeBg = m.type === 'income' ? '#eaf5ee' : '#fef2f2';
    if (m.category === '__add__') {
      const save = v => setM('category', (v || '').trim());
      return h('div', { style: { display: 'flex', gap: 6 } },
        h('input', { autoFocus: true, type: 'text', placeholder: 'New category name… / نیا زمرہ', maxLength: 40,
          style: { flex: 1, border: '1.5px solid ' + accent, borderRadius: 10, padding: '10px 12px', fontSize: 14, background: '#fdfcf8', outline: 'none' },
          onKeyDown: e => { if (e.key === 'Enter') { e.preventDefault(); save(e.target.value); } else if (e.key === 'Escape') setM('category', ''); },
          onBlur: e => save(e.target.value) }),
        h('button', { type: 'button', onClick: () => setM('category', ''), style: { padding: '8px 12px', borderRadius: 8, background: '#f4f1e6', fontSize: 12, fontWeight: 600, color: '#7a7663' } }, '✕'),
      );
    }
    const list = this.getCategoryList(m.type);
    // A just-typed category has no saved entry yet, so add it here to keep it visible and selected.
    const opts = m.category && !list.some(c => c.name === m.category) ? [...list, { emoji: '🏷️', name: m.category }] : list;
    return h('div', { style: { display: 'flex', flexWrap: 'wrap', gap: 6 } },
      ...opts.map(cat => h('button', { key: cat.name, onClick: () => setM('category', cat.name), style: { padding: '8px 14px', borderRadius: 8, fontSize: 12, fontWeight: 600, background: m.category === cat.name ? activeBg : '#f4f1e6', color: m.category === cat.name ? accent : '#3a4a3f', border: '1.5px solid ' + (m.category === cat.name ? accent : '#ece8dc') } }, cat.emoji + ' ' + cat.name)),
      h('button', { key: '__add__', onClick: () => setM('category', '__add__'), style: { padding: '8px 14px', borderRadius: 8, fontSize: 12, fontWeight: 700, background: '#fdfcf8', color: accent, border: '1.5px dashed ' + accent } }, '➕ Add'),
    );
  }

  _builtinCities = ['Lahore','Karachi','Islamabad','Rawalpindi','Faisalabad','Multan','Peshawar','Quetta','Sialkot','Gujranwala','Gujrat','Bahawalpur','Sargodha','Rahim Yar Khan','Jhang','Chiniot','Shorkot','Sahiwal'];
  getCityList() {
    const builtin = new Set(this._builtinCities);
    const custom = [];
    (this.state.customers || []).forEach(c => { if (c.city && !c._deleted && !builtin.has(c.city)) custom.push(c.city); });
    return [...this._builtinCities, ...([...new Set(custom)].sort())];
  }
  cityField(value, onChange, style) {
    const h = this.h;
    if (value === '__add__') {
      return h('div', { style: { display: 'flex', gap: 6 } },
        h('input', { autoFocus: true, type: 'text', placeholder: 'Type city name...', style: { ...style, flex: 1 }, onKeyDown: e => { if (e.key === 'Enter' && e.target.value.trim()) onChange(e.target.value.trim()); }, onBlur: e => { if (e.target.value.trim()) onChange(e.target.value.trim()); else onChange(''); } }),
        h('button', { type: 'button', onClick: () => onChange(''), style: { padding: '6px 10px', borderRadius: 8, background: '#f4f1e6', fontSize: 11, fontWeight: 600, color: '#7a7663' } }, '✕'),
      );
    }
    const cities = this.getCityList();
    const isCustom = value && !this._builtinCities.includes(value) && !cities.includes(value);
    const opts = isCustom ? [...cities, value] : cities;
    return h('select', { value: value, onChange: e => onChange(e.target.value), style },
      h('option', { value: '' }, 'Select city…'),
      ...opts.map(c => h('option', { key: c, value: c }, c)),
      h('option', { value: '__add__' }, '➕ Add new city…'),
    );
  }
  activeUdpiEntries() { return (this.state.udpiEntries || []).filter(u => !u._deleted); }
  getRecurring() { return (this.state.settings.recurring || []); }

  processRecurring = () => {
    const now = new Date();
    const pfx = now.getFullYear() + '-' + String(now.getMonth() + 1).padStart(2, '0');
    const day = now.getDate();
    const recurring = this.getRecurring();
    if (!recurring.length) return;
    let added = 0;
    const ledger = [...(this.state.ledger || [])];
    const updatedRec = recurring.map(r => {
      if (r.lastAdded === pfx) return r;
      const targetDay = Math.min(r.day || 1, new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate());
      if (day < targetDay) return r;
      const dateStr = pfx + '-' + String(targetDay).padStart(2, '0');
      const txId = 'le_rec_' + r.id + '_' + pfx;
      if (ledger.some(le => le.id === txId)) return { ...r, lastAdded: pfx };
      ledger.unshift({ id: txId, type: r.type, amount: r.amount, accountId: r.accountId, category: r.category, note: r.note || '(recurring)', date: dateStr });
      added++;
      return { ...r, lastAdded: pfx };
    });
    if (added) {
      const settings = { ...this.state.settings, recurring: updatedRec };
      this.setState({ ledger, settings });
    }
  };

  openRecurringModal = (editId) => {
    const accs = this.getAccounts();
    if (editId) {
      const r = this.getRecurring().find(x => x.id === editId);
      if (!r) return;
      this.setState({ recurringModal: { open: true, editId, type: r.type, amount: String(r.amount), accountId: r.accountId, category: r.category, note: r.note || '', day: r.day } });
    } else {
      this.setState({ recurringModal: { open: true, editId: null, type: 'expense', amount: '', accountId: accs.length > 0 ? accs[0].id : '', category: '', note: '', day: 1 } });
    }
  };
  closeRecurringModal = () => this.setState({ recurringModal: { ...this.state.recurringModal, open: false } });
  submitRecurring = () => {
    const m = this.state.recurringModal;
    const amount = parseFloat(m.amount);
    if (!amount || amount <= 0) { alert('Enter a valid amount'); return; }
    if (!m.category || m.category === '__add__') { alert('Select a category'); return; }
    if (!m.accountId) { alert('Select an account'); return; }
    const recurring = [...this.getRecurring()];
    if (m.editId) {
      const idx = recurring.findIndex(x => x.id === m.editId);
      if (idx >= 0) recurring[idx] = { ...recurring[idx], type: m.type, amount, accountId: m.accountId, category: m.category, note: m.note, day: m.day };
    } else {
      recurring.push({ id: 'rec_' + Date.now().toString(36), type: m.type, amount, accountId: m.accountId, category: m.category, note: m.note, day: m.day });
    }
    this.setState({ settings: { ...this.state.settings, recurring }, recurringModal: { ...m, open: false } });
  };
  deleteRecurring = (id) => {
    if (!confirm('Delete this recurring entry?\nیہ بار بار کا اندراج حذف کریں؟')) return;
    const recurring = this.getRecurring().filter(r => r.id !== id);
    this.setState({ settings: { ...this.state.settings, recurring } });
  };

  openUdpiModal = (editId, prefillPerson) => {
    const accs = this.getAccounts();
    if (editId) {
      this.requirePin(() => {
        const u = this.activeUdpiEntries().find(x => x.id === editId);
        if (!u) return;
        const existingTime = u.time || this._idTime24(u.id) || '';
        this.setState({ udpiModal: { open: true, editId, direction: u.direction, amount: String(u.amount), person: u.person, accountId: u.accountId, note: u.note || '', date: u.date, time: existingTime, dueDate: u.dueDate || '', category: u.category || '', photo: u.photo || null } });
      });
    } else {
      const now = new Date();
      const nowTime = String(now.getHours()).padStart(2, '0') + ':' + String(now.getMinutes()).padStart(2, '0');
      this.setState({ udpiModal: { open: true, editId: null, direction: 'lent', amount: '', person: prefillPerson || '', accountId: accs.length > 0 ? accs[0].id : '', note: '', date: this.todayStr(), time: nowTime, dueDate: '', category: '', photo: null } });
    }
  };
  closeUdpiModal = () => this.setState({ udpiModal: { ...this.state.udpiModal, open: false } });
  submitUdpiEntry = () => {
    const m = this.state.udpiModal;
    const amount = parseFloat(m.amount);
    if (!amount || amount <= 0) { alert('Enter a valid amount'); return; }
    if (!m.person.trim()) { alert('Enter person name / نام درج کریں'); return; }
    if (!m.accountId) { alert('Select an account'); return; }
    const udpiEntries = [...(this.state.udpiEntries || [])];
    const ledger = [...(this.state.ledger || [])];
    const person = m.person.trim();
    const now = new Date();
    const nowTime = String(now.getHours()).padStart(2, '0') + ':' + String(now.getMinutes()).padStart(2, '0');
    const timeVal = m.time || nowTime;
    if (m.editId) {
      const idx = udpiEntries.findIndex(x => x.id === m.editId);
      if (idx >= 0) {
        const old = udpiEntries[idx];
        udpiEntries[idx] = { ...old, direction: m.direction, amount, person, accountId: m.accountId, note: m.note, date: m.date, time: timeVal, dueDate: m.dueDate || '', category: m.category || '', photo: m.photo || old.photo || null };
        const li = ledger.findIndex(l => l.udpiRef === m.editId);
        if (li >= 0) ledger[li] = { ...ledger[li], type: m.direction === 'lent' ? 'expense' : 'income', amount, accountId: m.accountId, date: m.date, note: (m.direction === 'lent' ? 'Gave' : 'Got') + ' — ' + person + (m.note ? ' (' + m.note + ')' : ''), category: 'Udhar' };
      }
    } else {
      const udId = 'ud_' + Date.now().toString(36);
      udpiEntries.unshift({ id: udId, direction: m.direction, amount, person, accountId: m.accountId, note: m.note, date: m.date, time: timeVal, dueDate: m.dueDate || '', category: m.category || '', photo: m.photo || null, returned: false, returnedDate: '', returnedAmount: 0, partialReturns: [] });
      ledger.unshift({ id: 'le_' + Date.now().toString(36), type: m.direction === 'lent' ? 'expense' : 'income', amount, accountId: m.accountId, category: 'Udhar', note: (m.direction === 'lent' ? 'Gave' : 'Got') + ' — ' + person + (m.note ? ' (' + m.note + ')' : ''), date: m.date, udpiRef: udId });
    }
    this.setState({ udpiEntries, ledger, udpiModal: { ...m, open: false } });
  };
  markUdpiReturned = (id) => {
    this.requirePin(() => {
      const u = this.activeUdpiEntries().find(x => x.id === id);
      if (!u) return;
      const remaining = u.amount - (u.returnedAmount || 0);
      const input = prompt('Return amount / واپسی رقم\nRemaining: ' + this.fmtPKR(remaining), String(remaining));
      if (input === null) return;
      const returnAmt = parseFloat(input);
      if (!returnAmt || returnAmt <= 0) return;
      const newReturnedAmount = Math.min((u.returnedAmount || 0) + returnAmt, u.amount);
      const fullyReturned = newReturnedAmount >= u.amount;
      const partialReturns = [...(u.partialReturns || []), { amount: returnAmt, date: this.todayStr(), id: 'pr_' + Date.now().toString(36) }];
      const udpiEntries = (this.state.udpiEntries || []).map(x => x.id === id ? { ...x, returnedAmount: newReturnedAmount, returned: fullyReturned, returnedDate: fullyReturned ? this.todayStr() : '', partialReturns } : x);
      const ledger = [...(this.state.ledger || [])];
      const returnType = u.direction === 'lent' ? 'income' : 'expense';
      ledger.unshift({ id: 'le_' + Date.now().toString(36), type: returnType, amount: returnAmt, accountId: u.accountId, category: 'Udhar Return', note: (u.direction === 'lent' ? 'Got back' : 'Paid back') + ' — ' + u.person + (fullyReturned ? ' (settled)' : ''), date: this.todayStr(), udpiRef: id });
      this.setState({ udpiEntries, ledger });
    });
  };
  _waPhone = (raw) => {
    if (!raw) return '';
    let clean = String(raw).replace(/\D/g, '');
    if (clean.startsWith('00')) clean = clean.substring(2);
    if (clean.startsWith('0')) clean = '92' + clean.substring(1);
    else if (!clean.startsWith('92') && clean.length === 10) clean = '92' + clean;
    return clean;
  };
  _getUdharPersonPhone = (personName) => {
    if (!personName) return null;
    const meta = this.getUdharMeta(personName);
    if (meta && meta.phone) return meta.phone;
    const pName = personName.trim().toLowerCase();
    const custs = this.state.customers || [];
    const live = custs.filter(x => !x._deleted && x.phone && x.name);
    const c = live.find(x => x.name.trim().toLowerCase() === pName)
      || live.find(x => { const n = x.name.trim().toLowerCase(); return n.length >= 4 && (pName.startsWith(n) || n.startsWith(pName)); });
    return c ? c.phone : null;
  };
  _statementPhoneMatches = (q) => {
    const s = (q || '').trim().toLowerCase();
    if (s.length < 2) return [];
    const plans = this.state.plans || [];
    const digits = s.replace(/\D/g, '');
    return (this.state.customers || [])
      .filter(c => !c._deleted && c.phone)
      .map(c => {
        const vch = plans.filter(p => !p._deleted && p.customerId === c.id).map(p => p.voucherNo).filter(Boolean);
        return { c, vch };
      })
      .filter(({ c, vch }) => (c.name || '').toLowerCase().includes(s)
        || (digits.length >= 3 && String(c.phone).replace(/\D/g, '').includes(digits))
        || vch.some(v => v.toLowerCase().includes(s)))
      .slice(0, 6);
  };
  shareUdharStatement = (personName) => {
    this.openStatementModal(personName);
  };
  deleteUdpiEntry = (id) => {
    this.requirePin(() => {
      if (!confirm('Delete this entry?\nیہ اندراج حذف کریں؟')) return;
      const udpiEntries = (this.state.udpiEntries || []).map(u => u.id === id ? { ...u, _deleted: true } : u);
      const ledger = (this.state.ledger || []).map(l => l.udpiRef === id ? { ...l, _deleted: true } : l);
      this.setState({ udpiEntries, ledger });
    });
  };

  deleteAllUdpiForPerson = (personName) => {
    this.requirePin(() => {
      const count = this.activeUdpiEntries().filter(u => u.person.trim().toLowerCase() === personName.toLowerCase()).length;
      if (!confirm('Delete ALL ' + count + ' entries for ' + personName + '?\nکیا آپ ' + personName + ' کے تمام ' + count + ' اندراجات حذف کرنا چاہتے ہیں؟\n\nThis cannot be undone!')) return;
      const ids = this.activeUdpiEntries().filter(u => u.person.trim().toLowerCase() === personName.toLowerCase()).map(u => u.id);
      const udpiEntries = (this.state.udpiEntries || []).map(u => ids.includes(u.id) ? { ...u, _deleted: true } : u);
      const ledger = (this.state.ledger || []).map(l => l.udpiRef && ids.includes(l.udpiRef) ? { ...l, _deleted: true } : l);
      this.setState({ udpiEntries, ledger, udharPerson: null });
    });
  };

  toggleUdharPin = (name) => {
    const s = { ...(this.state.settings || {}) };
    const pins = [...(s.udharPins || [])];
    const idx = pins.indexOf(name);
    if (idx >= 0) pins.splice(idx, 1); else pins.push(name);
    s.udharPins = pins;
    this.setState({ settings: s });
  };
  isUdharPinned = (name) => ((this.state.settings || {}).udharPins || []).includes(name);
  setUdharMeta = (name, key, value) => {
    const s = { ...(this.state.settings || {}) };
    const meta = { ...(s.udharMeta || {}) };
    meta[name] = { ...(meta[name] || {}), [key]: value };
    s.udharMeta = meta;
    this.setState({ settings: s });
  };
  getUdharMeta = (name) => ((this.state.settings || {}).udharMeta || {})[name] || {};
  getUdharTrust = (personName) => {
    const entries = this.activeUdpiEntries().filter(u => u.person.trim().toLowerCase() === personName.toLowerCase());
    const lentEntries = entries.filter(u => u.direction === 'lent');
    if (lentEntries.length === 0) return { score: 0, label: 'New', color: '#7a7663' };
    const settled = lentEntries.filter(u => u.returned).length;
    const total = lentEntries.length;
    const rate = total > 0 ? settled / total : 0;
    const onTime = lentEntries.filter(u => u.returned && u.dueDate && u.returnedDate && u.returnedDate <= u.dueDate).length;
    const withDue = lentEntries.filter(u => u.returned && u.dueDate).length;
    const onTimeRate = withDue > 0 ? onTime / withDue : 1;
    const combined = (rate * 0.6 + onTimeRate * 0.4);
    if (total <= 1) return { score: 0, label: 'New', color: '#7a7663', rate: Math.round(rate * 100) };
    if (combined >= 0.8) return { score: 5, label: 'Excellent', color: '#0f6b4b', rate: Math.round(rate * 100) };
    if (combined >= 0.6) return { score: 4, label: 'Good', color: '#15803d', rate: Math.round(rate * 100) };
    if (combined >= 0.4) return { score: 3, label: 'Average', color: '#d97706', rate: Math.round(rate * 100) };
    if (combined >= 0.2) return { score: 2, label: 'Poor', color: '#ea580c', rate: Math.round(rate * 100) };
    return { score: 1, label: 'Risky', color: '#b91c1c', rate: Math.round(rate * 100) };
  };

  bulkSettle = (personName) => {
    const entries = this.activeUdpiEntries().filter(u => u.person.trim().toLowerCase() === personName.toLowerCase() && !u.returned);
    if (entries.length === 0) { alert('No pending entries to settle.'); return; }
    const total = entries.reduce((s, u) => s + (u.amount - (u.returnedAmount || 0)), 0);
    if (!confirm('Settle all ' + entries.length + ' pending entries for ' + personName + '?\nTotal: ' + this.fmtPKR(total) + '\n\nسب بقایا اندراجات کو برابر کریں؟')) return;
    const today = this.todayStr();
    const ledger = [...(this.state.ledger || [])];
    const udpiEntries = (this.state.udpiEntries || []).map(u => {
      if (u.person.trim().toLowerCase() === personName.toLowerCase() && !u.returned && !u._deleted) {
        const rem = u.amount - (u.returnedAmount || 0);
        if (rem > 0) {
          const returnType = u.direction === 'lent' ? 'income' : 'expense';
          ledger.unshift({
            id: 'le_' + Date.now().toString(36) + '_' + u.id,
            type: returnType,
            amount: rem,
            accountId: u.accountId,
            category: 'Udhar Return',
            note: (u.direction === 'lent' ? 'Got back' : 'Paid back') + ' — ' + u.person + ' (settled)',
            date: today,
            udpiRef: u.id,
          });
        }
        const pr = rem > 0 ? [...(u.partialReturns || []), { amount: rem, date: today, id: 'pr_' + Date.now().toString(36) }] : (u.partialReturns || []);
        return { ...u, returned: true, returnedDate: today, returnedAmount: u.amount, partialReturns: pr };
      }
      return u;
    });
    this.setState({ udpiEntries, ledger });
    const phone = this._getUdharPersonPhone(personName);
    if (phone) {
      const msg = 'Assalam o Alaikum ' + personName + '! ✅\n\nAp ka hisaab baraabar ho gaya hai.\nTotal settled: ' + this.fmtPKR(total) + '\n\nShukriya! 🙏\n\n— ' + (this.state.settings.shopName || 'Shop');
      if (confirm('Send settlement receipt via WhatsApp?\nواٹس ایپ پر تصفیہ رسید بھیجیں؟')) {
        const waNum = this._waPhone(phone);
        window.open('https://wa.me/' + waNum + '?text=' + encodeURIComponent(msg), '_blank');
      }
    }
  };
  exportUdharBook = () => {
    const parties = this._getUdharParties();
    const entries = this.activeUdpiEntries();
    const today = this.todayStr();
    const shopName = ((this.state.settings || {}).businessName || '').trim() || this.state.settings.shopName || 'Warraich Corporation';
    let text = '📒 UDHAR BOOK — ' + shopName + '\n';
    text += '📅 ' + new Date(today + 'T00:00:00').toLocaleDateString('en', { day: '2-digit', month: 'short', year: 'numeric' }) + '\n';
    text += '━━━━━━━━━━━━━━━━━━━\n\n';
    const totalR = parties.reduce((s, p) => s + Math.max(0, p.balance), 0);
    const totalP = parties.reduce((s, p) => s + Math.max(0, -p.balance), 0);
    text += '💰 Net Position: ' + (totalR >= totalP ? '+' : '-') + this.fmtPKR(Math.abs(totalR - totalP)) + '\n';
    text += '📈 You\'ll Get: ' + this.fmtPKR(totalR) + ' (' + parties.filter(p => p.balance > 0).length + ' people)\n';
    text += '📉 You\'ll Give: ' + this.fmtPKR(totalP) + ' (' + parties.filter(p => p.balance < 0).length + ' people)\n\n';
    parties.filter(p => p.balance !== 0).sort((a, b) => Math.abs(b.balance) - Math.abs(a.balance)).forEach(p => {
      text += (p.balance > 0 ? '🔴 ' : '🟢 ') + p.name + ': ' + this.fmtPKR(Math.abs(p.balance)) + (p.balance > 0 ? ' (receivable)' : ' (payable)') + '\n';
    });
    text += '\n━━━━━━━━━━━━━━━━━━━\nTotal entries: ' + entries.length + ' | Parties: ' + parties.length + '\nWarraich Corporation\nRizwan Warraich: 03436217017\nBilawer Khan: 03452245125';
    if (navigator.clipboard) {
      navigator.clipboard.writeText(text).then(() => alert('Report copied to clipboard!\nرپورٹ کلپ بورڈ پر کاپی ہو گئی'));
    } else {
      prompt('Copy this report:', text);
    }
  };
  printUdharStatement = (personName, customNote = '', customTitle = '', phone = '') => {
    const entries = this.activeUdpiEntries().filter(u => u.person.trim().toLowerCase() === personName.toLowerCase());
    entries.sort((a, b) => {
      const cmp = (a.date || '').localeCompare(b.date || '');
      if (cmp !== 0) return cmp;
      return (a.time || '').localeCompare(b.time || '');
    });
    const shopName = ((this.state.settings || {}).businessName || '').trim() || (this.state.settings || {}).shopName || 'Warraich Corporation';
    let lent = 0, borrowed = 0, runBal = 0;
    entries.forEach(u => { if (u.direction === 'lent' && !u.returned) lent += u.amount - (u.returnedAmount || 0); if (u.direction === 'borrowed' && !u.returned) borrowed += u.amount - (u.returnedAmount || 0); });
    const balance = lent - borrowed;
    let titleText = customTitle && customTitle.trim() ? customTitle.trim() : ('Statement — ' + personName);
    titleText = titleText.replace(/^\*+|\*+$/g, '').trim();

    const rawPhone = (phone || '').trim() || this._getUdharPersonPhone(personName) || '';
    const custs = this.state.customers || [];
    const pName = (personName || '').trim().toLowerCase();
    const cust = custs.find(x => x.name && x.name.trim().toLowerCase() === pName) ||
      custs.find(x => x.name && (pName.startsWith(x.name.trim().toLowerCase()) || x.name.trim().toLowerCase().startsWith(pName))) ||
      (rawPhone && custs.find(x => !x._deleted && x.phone === rawPhone));
    const custAddress = cust ? [cust.address, cust.city].filter(Boolean).join(', ') : '';

    const isDefaultTitle = !customTitle ||
      customTitle.trim() === ('Statement — ' + personName) ||
      customTitle.trim() === ('Statement - ' + personName) ||
      customTitle.trim() === 'Statement —' ||
      customTitle.trim() === 'Statement -' ||
      customTitle.trim() === 'Statement';
    const headerTitle = isDefaultTitle ? 'Statement —' : titleText;

    const customerInfoHtml = '<div style="margin-top:6px;font-size:12px;color:#334155;line-height:1.55;font-weight:600">' +
      '<div>Customer: <span style="color:#16211c;font-weight:800">' + personName + '</span>' + (cust && cust.nameUr ? ' <span class="ur" style="color:#7a7663;font-weight:600">(' + cust.nameUr + ')</span>' : '') + '</div>' +
      (rawPhone ? '<div>Phone: <span style="color:#16211c;font-weight:700">' + rawPhone + '</span></div>' : '') +
      (cust && cust.cnic ? '<div>CNIC: <span style="color:#16211c;font-weight:600">' + cust.cnic + '</span></div>' : '') +
      (custAddress ? '<div>Address: <span style="color:#16211c;font-weight:600">' + custAddress + '</span></div>' : '') +
      '</div>';

    const waPhone = this._waPhone(rawPhone);
    const waMsg = this.buildUdharStatementText(personName, customNote, customTitle);
    const waUrl = waPhone
      ? 'https://wa.me/' + waPhone + '?text=' + encodeURIComponent(waMsg)
      : 'https://wa.me/?text=' + encodeURIComponent(waMsg);

    const rows = entries.map((u, idx) => {
      const amt = u.amount - (u.returnedAmount || 0);
      if (!u.returned) { if (u.direction === 'lent') runBal += amt; else runBal -= amt; }
      const timeStr = this._entryTime(u);
      const dateDisplay = u.date + (timeStr ? '<br><small style="color:#000000;font-weight:600">' + timeStr + '</small>' : '');
      // Phones show these under the description instead of as two more columns.
      const sub = [u.category, u.dueDate && 'Due ' + u.dueDate].filter(Boolean).join(' · ');
      const photoThumb = u.photo
        ? '<div style="margin-top:6px"><a href="#receipt-' + (u.id || idx) + '" style="display:inline-flex;align-items:center;gap:4px;text-decoration:none"><img src="' + u.photo + '" alt="Receipt" style="width:48px;height:48px;border-radius:6px;object-fit:cover;border:1.5px solid #0f6b4b;box-shadow:0 1px 3px rgba(0,0,0,0.1)"><span style="font-size:10px;color:#0f6b4b;font-weight:700">📷 View</span></a></div>'
        : '';
      return '<tr><td>' + dateDisplay + '</td><td style="font-weight:600">' + (u.note || (u.direction === 'lent' ? 'Gave' : 'Got')) + (sub ? '<div class="sub">' + sub + '</div>' : '') + photoThumb + '</td><td class="wide">' + (u.category || '-') + '</td><td style="color:#000000;font-weight:800">' + (u.direction === 'lent' ? 'GAVE ' : 'GOT ') + this.fmtPKR(u.amount) + '</td><td style="font-weight:700">' + (u.returned ? 'Settled' : this.fmtPKR(runBal)) + '</td><td class="wide">' + (u.dueDate || '-') + '</td></tr>';
    }).join('');

    const photoEntries = entries.filter(u => u.photo);
    const photoSectionHtml = photoEntries.length > 0 ? (
      '<div class="receipts-section">' +
        '<div style="font-size:14px;font-weight:800;color:#0f6b4b;margin-bottom:12px;display:flex;align-items:center;justify-content:space-between">' +
          '<span>📷 Attached Receipts / Photos (' + photoEntries.length + ')</span>' +
          '<span style="font-size:11px;color:#7a7663;font-weight:600">منسلکہ رسیدیں اور تصاویر</span>' +
        '</div>' +
        '<div class="receipt-grid">' +
          photoEntries.map((u, pIdx) => {
            const timeStr = this._entryTime(u);
            const dateStr = u.date + (timeStr ? ' ' + timeStr : '');
            const actionStr = (u.direction === 'lent' ? '💸 Gave: ' : '📥 Got: ') + this.fmtPKR(u.amount);
            const noteStr = u.note ? ' · ' + u.note : '';
            return '<div id="receipt-' + (u.id || pIdx) + '" class="receipt-card">' +
              '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px">' +
                '<span style="font-size:11px;font-weight:700;color:#0f6b4b">' + dateStr + '</span>' +
                (u.category ? '<span style="font-size:10px;padding:2px 6px;border-radius:4px;background:#eaf5ee;color:#0f6b4b;font-weight:700">' + u.category + '</span>' : '') +
              '</div>' +
              '<div style="font-size:12px;font-weight:800;color:#16211c;margin-bottom:8px">' + actionStr + '<span style="font-weight:600;color:#555">' + noteStr + '</span></div>' +
              '<a href="' + u.photo + '" target="_blank" title="Click to view full image" style="display:block;text-decoration:none">' +
                '<img src="' + u.photo + '" alt="Receipt">' +
              '</a>' +
            '</div>';
          }).join('') +
        '</div>' +
      '</div>'
    ) : '';

    const noteHtml = customNote && customNote.trim() ? '<div style="margin-top:8px;padding:8px 12px;background:#f0fdf4;border-left:4px solid #0f6b4b;border-radius:4px;font-size:13px;color:#0f6b4b;font-weight:600"><strong>Note:</strong> ' + customNote.trim() + '</div>' : '';
    const html = '<!DOCTYPE html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no"><title>' + titleText + '</title><style>*{margin:0;padding:0;box-sizing:border-box}body{font-family:system-ui,-apple-system,sans-serif;padding:16px 20px 40px;color:#16211c;max-width:820px;margin:0 auto;background:#ffffff}h1{font-size:24px;margin-bottom:4px;font-weight:800;color:#0f6b4b}h2{font-size:15px;color:#334155;margin-bottom:4px;font-weight:700}.header{display:flex;justify-content:space-between;align-items:flex-start;border-bottom:3px solid #0f6b4b;padding-bottom:16px;margin-bottom:20px}.summary{display:grid;grid-template-columns:1fr 1fr 1fr;gap:12px;margin-bottom:20px}.summary div{background:#f0fdf4;border:1.5px solid #0f6b4b;border-radius:8px;padding:12px;text-align:center}.summary .label{font-size:11px;text-transform:uppercase;letter-spacing:.05em;color:#0f6b4b;font-weight:800}.summary .val{font-size:20px;font-weight:900;margin-top:4px}table{width:100%;border-collapse:collapse;font-size:12px}th{background:#0f6b4b;color:#ffffff;padding:9px 10px;text-align:left;font-weight:800;font-size:11px;letter-spacing:.02em}td{padding:8px 10px;border-bottom:1px solid #d1fae5;color:#16211c}tr:nth-child(even){background:#f9fdfa}.receipts-section{margin-top:24px;padding-top:16px;border-top:2px solid #0f6b4b}.receipt-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));gap:14px;margin-top:10px}.receipt-card{background:#f9fdfa;border:1.5px solid #d1fae5;border-radius:10px;padding:12px;page-break-inside:avoid;break-inside:avoid}.receipt-card img{width:100%;max-height:280px;object-fit:contain;border-radius:6px;border:1px solid #e2e8f0;background:#ffffff;display:block}.footer{margin-top:20px;padding-top:12px;border-top:2px solid #0f6b4b;display:flex;justify-content:space-between;font-size:11px;color:#0f6b4b;font-weight:700}.no-print{}@media print{.no-print,button,.action-bar{display:none !important}body{padding:12px !important}.receipt-card{break-inside:avoid !important;page-break-inside:avoid !important}img{-webkit-print-color-adjust:exact;print-color-adjust:exact}}.action-bar{position:sticky;top:0;background:#ffffff;padding:10px 0 14px;margin-bottom:16px;border-bottom:2px solid #0f6b4b;display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;z-index:1000}.btn-back{padding:9px 16px;border-radius:8px;background:#16211c;color:#ffffff;font-weight:800;border:none;cursor:pointer;font-size:13px;display:inline-flex;align-items:center;gap:6px;text-decoration:none}.btn-back:hover{background:#000000}.btn-wa{padding:9px 16px;border-radius:8px;background:#25D366;color:#ffffff;font-weight:800;border:none;cursor:pointer;font-size:13px;display:inline-flex;align-items:center;gap:6px;text-decoration:none;box-shadow:0 2px 6px rgba(37,211,102,0.3)}.btn-wa:hover{background:#1eb855}.btn-print{padding:9px 16px;border-radius:8px;background:#0f6b4b;color:#ffffff;font-weight:800;border:none;cursor:pointer;font-size:13px;display:inline-flex;align-items:center;gap:6px}.btn-print:hover{background:#0b5037}.sub{display:none;font-size:10.5px;font-weight:500;color:#5f6b5a;margin-top:2px}@media screen and (max-width:600px){body{padding:12px 12px 32px}.header{flex-direction:column;gap:10px}.header>div:last-child{text-align:left!important}.summary{gap:6px}.summary div{padding:8px 4px}.summary .label{font-size:9.5px}.summary .val{font-size:14px}.summary div div{padding:0;border:0;background:none}table{font-size:11.5px}th,td{padding:8px 5px}th{font-size:10px}td:first-child{white-space:nowrap}td:nth-child(2){overflow-wrap:anywhere}.wide{display:none}.sub{display:block}}</style></head><body>' +
      '<div class="action-bar no-print"><button type="button" onclick="goBack()" class="btn-back">← Back / واپس جائیں</button><div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap"><a href="' + waUrl + '" target="_blank" class="btn-wa">💬 Send text / میسج بھیجیں</a><button type="button" onclick="window.print()" class="btn-print">🖨 Print / PDF</button></div></div>' +
      '<div class="header"><div><h1>' + shopName + '</h1><h2>' + headerTitle + '</h2>' + customerInfoHtml + noteHtml + '</div><div style="text-align:right;font-size:12px;color:#334155;font-weight:600;line-height:1.5"><div>Date: ' + this.todayStr() + '</div><div>Entries: ' + entries.length + '</div><div style="margin-top:6px;padding-top:6px;border-top:1px dashed #d1fae5"><div>Owner: Rizwan Warraich (03436217017)</div><div>Bilawer Khan: 03452245125</div></div></div></div>' +
      '<div class="summary"><div><div class="label">Total Gave</div><div class="val" style="color:#dc2626">' + this.fmtPKR(entries.filter(u => u.direction === 'lent').reduce((s, u) => s + u.amount, 0)) + '</div></div><div><div class="label">Total Got</div><div class="val" style="color:#0f6b4b">' + this.fmtPKR(entries.filter(u => u.direction === 'borrowed').reduce((s, u) => s + u.amount, 0)) + '</div></div><div><div class="label">Balance</div><div class="val" style="color:' + (balance > 0 ? '#dc2626' : '#0f6b4b') + '">' + this.fmtPKR(Math.abs(balance)) + '</div><div style="font-size:11px;color:' + (balance > 0 ? '#dc2626' : '#0f6b4b') + ';font-weight:700;margin-top:2px">' + (balance > 0 ? 'Receivable' : balance < 0 ? 'Payable' : 'Clear') + '</div></div></div>' +
      '<table><thead><tr><th>Date & Time</th><th>Description</th><th class="wide">Category</th><th>Amount</th><th>Balance</th><th class="wide">Due Date</th></tr></thead><tbody>' + rows + '</tbody></table>' +
      photoSectionHtml +
      '<div class="footer"><div><div>Warraich Corporation · Rizwan Warraich: 03436217017</div><div style="margin-top:2px">Bilawer Khan: 03452245125</div></div><span>Printed on ' + new Date().toLocaleString() + '</span></div>' +
      '<div class="no-print" style="text-align:center;margin-top:24px;padding-top:16px;border-top:2px solid #0f6b4b;display:flex;justify-content:center;gap:10px;flex-wrap:wrap"><button type="button" onclick="goBack()" class="btn-back">← Back / واپس جائیں</button><a href="' + waUrl + '" target="_blank" class="btn-wa">💬 Send text / میسج بھیجیں</a><button type="button" onclick="window.print()" class="btn-print">🖨 Print / Save PDF</button></div>' +
      '<script>function goBack(){try{if(window.opener&&!window.opener.closed){window.close();return;}}catch(e){}if(window.history.length>1){window.history.back();}else{try{window.close();}catch(e){}window.location.href=window.location.origin||"/";}}window.addEventListener("keydown",function(e){if(e.key==="Escape")goBack();});</script>' +
      WA_PDF_SLOT + '</body></html>';
    this.openPdfSheet(html, { title: titleText, text: waMsg, phone: rawPhone });
  };
  exportUdharCSV = () => {
    const entries = this.activeUdpiEntries();
    const parties = this._getUdharParties();
    let csv = 'Date,Person,Direction,Amount,Returned Amount,Note,Category,Due Date,Settled,Account\n';
    entries.sort((a, b) => (a.date || '').localeCompare(b.date || ''));
    const accs = this.getAccounts();
    entries.forEach(u => {
      const acc = accs.find(a => a.id === u.accountId);
      csv += [u.date, '"' + u.person.replace(/"/g, '""') + '"', u.direction, u.amount, u.returnedAmount || 0, '"' + (u.note || '').replace(/"/g, '""') + '"', u.category || '', u.dueDate || '', u.returned ? 'Yes' : 'No', acc ? acc.name : ''].join(',') + '\n';
    });
    csv += '\n\nSummary\n';
    csv += 'Total Parties,' + parties.length + '\n';
    csv += 'Total Receivable,' + parties.reduce((s, p) => s + Math.max(0, p.balance), 0) + '\n';
    csv += 'Total Payable,' + parties.reduce((s, p) => s + Math.max(0, -p.balance), 0) + '\n';
    csv += 'Total Entries,' + entries.length + '\n';
    csv += 'Generated,' + new Date().toLocaleString() + '\n';
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'udhar-book-' + this.todayStr() + '.csv';
    a.click();
    URL.revokeObjectURL(url);
  };
  handleUdharPhoto = (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    try { e.target.value = ''; } catch (_) {}
    // Shrink to a receipt-readable JPEG, show it at once, then swap in a Storage
    // link so the photo never bloats the synced shop data. Offline, the small
    // preview is kept and saved as-is.
    const img = new Image();
    const src = URL.createObjectURL(file);
    img.onload = async () => {
      URL.revokeObjectURL(src);
      const scale = Math.min(1, 1280 / Math.max(img.width, img.height));
      const c = document.createElement('canvas');
      c.width = Math.round(img.width * scale); c.height = Math.round(img.height * scale);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      const preview = c.toDataURL('image/jpeg', 0.72);
      this.setState({ udpiModal: { ...this.state.udpiModal, photo: preview } });
      const blob = await new Promise(r => c.toBlob(r, 'image/jpeg', 0.72));
      const url = blob && await this._uploadReceipt(blob);
      if (url && this.state.udpiModal && this.state.udpiModal.photo === preview) {
        this.setState({ udpiModal: { ...this.state.udpiModal, photo: url } });
      }
    };
    img.onerror = () => { URL.revokeObjectURL(src); alert('Could not read this photo\nتصویر نہیں کھل سکی'); };
    img.src = src;
  };
  _uploadReceipt = async (blob) => {
    try {
      const name = Date.now().toString(36) + '-' + Array.from(crypto.getRandomValues(new Uint8Array(12))).map(b => b.toString(16).padStart(2, '0')).join('') + '.jpg';
      const { error } = await supabase.storage.from('receipts').upload(name, blob, { contentType: 'image/jpeg' });
      if (error) return null;
      return supabase.storage.from('receipts').getPublicUrl(name).data.publicUrl;
    } catch (e) { return null; }
  };
  shareUdharBookWhatsApp = () => {
    const parties = this._getUdharParties();
    const today = this.todayStr();
    const shopName = this.state.settings.shopName || 'Shop';
    let text = '📒 UDHAR BOOK — ' + shopName + '\n📅 ' + new Date(today + 'T00:00:00').toLocaleDateString('en', { day: '2-digit', month: 'short', year: 'numeric' }) + '\n\n';
    const totalR = parties.reduce((s, p) => s + Math.max(0, p.balance), 0);
    const totalP = parties.reduce((s, p) => s + Math.max(0, -p.balance), 0);
    text += '💰 Net: ' + (totalR >= totalP ? '+' : '-') + this.fmtPKR(Math.abs(totalR - totalP)) + '\n\n';
    parties.filter(p => p.balance !== 0).sort((a, b) => Math.abs(b.balance) - Math.abs(a.balance)).forEach(p => {
      text += (p.balance > 0 ? '🔴 ' : '🟢 ') + p.name + ': ' + this.fmtPKR(Math.abs(p.balance)) + '\n';
    });
    window.open('https://wa.me/?text=' + encodeURIComponent(text), '_blank');
  };
  calcUdharInterest = (personName) => {
    const entries = this.activeUdpiEntries().filter(u => u.person.trim().toLowerCase() === personName.toLowerCase() && u.direction === 'lent' && !u.returned);
    if (entries.length === 0) { alert('No outstanding amounts to calculate interest on.'); return; }
    const rateStr = prompt('Enter monthly interest rate (%):\nماہانہ سود کی شرح (فیصد) درج کریں:', '2');
    if (!rateStr) return;
    const rate = parseFloat(rateStr) / 100;
    const today = new Date(this.todayStr());
    let totalInterest = 0;
    let details = '';
    entries.forEach(u => {
      const start = new Date(u.date + 'T00:00:00');
      const months = Math.max(0, (today - start) / (30 * 86400000));
      const remaining = u.amount - (u.returnedAmount || 0);
      const interest = Math.round(remaining * rate * months);
      totalInterest += interest;
      details += u.note || 'Entry';
      details += ': ' + this.fmtPKR(remaining) + ' × ' + months.toFixed(1) + ' months = ' + this.fmtPKR(interest) + '\n';
    });
    alert('Interest Calculation for ' + personName + '\nRate: ' + rateStr + '% per month\n\n' + details + '\n━━━━━━━━━━━━━━━━━━━\nTotal Interest: ' + this.fmtPKR(totalInterest) + '\nPrincipal + Interest: ' + this.fmtPKR(entries.reduce((s, u) => s + (u.amount - (u.returnedAmount || 0)), 0) + totalInterest));
  };

  buildUdharStatementText(personName, customNote = '', customTitle = '') {
    const entries = this.activeUdpiEntries().filter(u => u.person.trim().toLowerCase() === personName.toLowerCase());
    if (entries.length === 0) return '';
    const sorted = [...entries].sort((a, b) => {
      const cmp = (a.date || '').localeCompare(b.date || '');
      if (cmp !== 0) return cmp;
      return (a.time || '').localeCompare(b.time || '');
    });
    const shopName = ((this.state.settings || {}).businessName || '').trim() || (this.state.settings || {}).shopName || 'Warraich Corporation';

    let rawTitle = customTitle && customTitle.trim() ? customTitle.trim() : ('STATEMENT — ' + personName);
    rawTitle = rawTitle.replace(/^\*+|\*+$/g, '').trim();
    let text = '*' + rawTitle + '*\n';

    if (shopName) {
      text += '*Shop:* ' + shopName + '\n';
    }
    if (customNote && customNote.trim()) {
      text += '*Note:* ' + customNote.trim() + '\n';
    }
    const todayDate = new Date().toLocaleDateString('en-PK', { day: '2-digit', month: 'short', year: 'numeric' });
    text += '*Date:* ' + todayDate + '\n';
    text += '---------------------------------\n';

    let runBal = 0;
    sorted.forEach(u => {
      const amt = u.amount - (u.returnedAmount || 0);
      const isLent = u.direction === 'lent';
      const timeStr = this._entryTime(u);
      const dateDisplay = u.date + (timeStr ? ' ' + timeStr : '');
      const noteStr = u.note ? ' (' + u.note + ')' : '';
      const dirTag = isLent ? '*GAVE:* ' : '*GOT:* ';

      if (isLent) {
        runBal += amt;
      } else {
        runBal -= amt;
      }

      let line = dateDisplay + ' | ' + dirTag + this.fmtPKR(u.amount) + noteStr;
      if (u.returned) {
        line += ' *(Settled)*';
      } else if (u.returnedAmount > 0) {
        line += ' *(Paid ' + this.fmtPKR(u.returnedAmount) + ')*';
      }
      line += ' | *Bal:* ' + this.fmtPKR(runBal);
      text += line + '\n';
    });

    text += '---------------------------------\n';
    text += '*TOTAL BALANCE: ' + this.fmtPKR(Math.abs(runBal)) + '*\n';
    if (runBal > 0) {
      text += '*Status:* You owe us (آپ کے ذمے ہے)\n';
    } else if (runBal < 0) {
      text += '*Status:* We owe you (ہمارے ذمے ہے)\n';
    } else {
      text += '*Status:* All settled (حساب برابر ہے)\n';
    }
    text += '---------------------------------\n';
    text += '*Warraich Corporation*\n*Rizwan Warraich: 03436217017*\n*Bilawer Khan: 03452245125*\n';
    return text;
  }

  generateUdharStatement = (personName, customNote = '', customTitle = '') => {
    return this.buildUdharStatementText(personName, customNote, customTitle);
  };

  openStatementModal = (personName) => {
    const phone = this._getUdharPersonPhone(personName) || '';
    const customTitle = 'Statement — ' + personName;
    const customNote = '';
    const message = this.buildUdharStatementText(personName, customNote, customTitle);
    this.setState({
      udharStatementModal: {
        open: true,
        personName,
        phone,
        customTitle,
        customNote,
        message,
        isManualEdit: false,
        copied: false,
      }
    });
  };

  closeStatementModal = () => {
    this.setState({ udharStatementModal: null });
  };

  shareStatementWhatsApp = (personName) => {
    this.openStatementModal(personName);
  };

  copyStatement = (personName) => {
    this.openStatementModal(personName);
  };
  remindViaWhatsApp = (personName) => {
    const entries = this.activeUdpiEntries().filter(u => u.person.trim().toLowerCase() === personName.toLowerCase() && u.direction === 'lent' && !u.returned);
    if (entries.length === 0) { alert('No pending amounts for ' + personName); return; }
    const total = entries.reduce((s, u) => s + (u.amount - (u.returnedAmount || 0)), 0);
    const text = 'Assalam-o-Alaikum ' + personName + ',\n\nYaddhani / Reminder:\nAap per ' + this.fmtPKR(total) + ' baqaya hain.\n\n' + entries.map(u => '• ' + (u.note || 'Amount') + ': ' + this.fmtPKR(u.amount - (u.returnedAmount || 0)) + (u.dueDate ? ' (due: ' + u.dueDate + ')' : '')).join('\n') + '\n\nBara-e-karam jaldi ada karen.\nShukriya! 🙏';
    const phone = this._getUdharPersonPhone(personName);
    const waNum = this._waPhone(phone);
    window.open(waNum ? 'https://wa.me/' + waNum + '?text=' + encodeURIComponent(text) : 'https://wa.me/?text=' + encodeURIComponent(text), '_blank');
  };
  setUdharReminder = (personName) => {
    const days = prompt('Remind after how many days?\nکتنے دنوں بعد یاد دہانی؟', '7');
    if (!days) return;
    const d = parseInt(days);
    if (isNaN(d) || d < 1) { alert('Enter a valid number'); return; }
    const today = new Date(this.todayStr() + 'T00:00:00');
    today.setDate(today.getDate() + d);
    const reminderDate = today.toISOString().split('T')[0];
    this.setUdharMeta(personName, 'reminderDate', reminderDate);
    alert('Reminder set for ' + reminderDate + '\n' + personName + ' کے لیے یاد دہانی ' + reminderDate + ' کو');
  };
  sendWhatsAppAPI = async (phone, message) => {
    try {
      const resp = await this.apiFetch('/api/whatsapp-send', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone, message }),
      });
      const data = await resp.json();
      return data;
    } catch (err) {
      return { error: err.message };
    }
  };
  sendAutoReminders = async () => {
    this.setState({ udharAutoSending: true });
    try {
      const resp = await this.apiFetch('/api/whatsapp-remind', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ targets: 'auto' }),
      });
      const data = await resp.json();
      if (data.error) { alert('Error: ' + data.error); }
      else {
        const msg = 'Auto Reminders Sent!\n\n' +
          '✓ Sent: ' + data.sent + '\n' +
          (data.failed > 0 ? '✕ Failed: ' + data.failed + '\n' : '') +
          '\nDetails:\n' + (data.results || []).map(r => (r.ok ? '✓ ' : '✕ ') + r.name + (r.error ? ' — ' + r.error : '')).join('\n');
        alert(msg);
      }
    } catch (err) {
      alert('Network error: ' + err.message);
    }
    this.setState({ udharAutoSending: false });
  };
  sendSingleReminder = async (personName) => {
    const entries = this.activeUdpiEntries().filter(u => u.person.trim().toLowerCase() === personName.toLowerCase() && u.direction === 'lent' && !u.returned);
    if (entries.length === 0) { alert('No pending amounts'); return; }
    const phone = this._getUdharPersonPhone(personName);
    if (!phone) { alert('No phone number for ' + personName + '. Add it in customer details or udhar notes.'); return; }
    const total = entries.reduce((s, u) => s + (u.amount - (u.returnedAmount || 0)), 0);
    const message = 'Assalam-o-Alaikum ' + personName + ',\n\nYaddhani / Reminder:\nAap per ' + this.fmtPKR(total) + ' baqaya hain.\n\n' +
      entries.slice(0, 5).map(u => '• ' + (u.note || 'Amount') + ': ' + this.fmtPKR(u.amount - (u.returnedAmount || 0)) + (u.dueDate ? ' (due: ' + u.dueDate + ')' : '')).join('\n') +
      '\n\nBara-e-karam jaldi ada karen.\nShukriya! 🙏';
    this.setState({ udharAutoSending: true });
    const result = await this.sendWhatsAppAPI(phone, message);
    this.setState({ udharAutoSending: false });
    if (result.ok) alert('✓ Reminder sent to ' + personName + ' via WhatsApp!');
    else if (result.error) {
      if (result.error.includes('not connected') || result.error.includes('not configured')) { alert('WhatsApp not connected.\nConnect your WhatsApp from Udhar Book header.\n\nواٹس ایپ منسلک نہیں۔'); this.setState({ waModal: true }); this.startWAPolling(); }
      else alert('Failed: ' + result.error);
    }
  };
  checkWhatsAppConfig = async () => {
    try {
      const resp = await this.apiFetch('/api/whatsapp-status');
      const data = await resp.json();
      return data.status === 'ready';
    } catch { return false; }
  };
  pollWhatsAppStatus = async () => {
    try {
      const resp = await this.apiFetch('/api/whatsapp-status');
      const data = await resp.json();
      this.setState({ waStatus: data.status, waQR: data.qr || null, waBotEnabled: data.botEnabled || false });
    } catch {}
  };
  startWAPolling = () => {
    this.pollWhatsAppStatus();
    if (this.state.waPolling) clearInterval(this.state.waPolling);
    const id = setInterval(() => this.pollWhatsAppStatus(), 3000);
    this.setState({ waPolling: id });
  };
  stopWAPolling = () => {
    if (this.state.waPolling) { clearInterval(this.state.waPolling); this.setState({ waPolling: null }); }
  };
  connectWhatsApp = async () => {
    try {
      await this.apiFetch('/api/whatsapp-status', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'connect' }) });
      this.setState({ waModal: true });
      this.startWAPolling();
    } catch (err) { alert('Failed to start WhatsApp: ' + err.message); }
  };
  disconnectWhatsApp = async () => {
    if (!confirm('Disconnect WhatsApp?\nواٹس ایپ منقطع کریں؟')) return;
    try {
      await this.apiFetch('/api/whatsapp-status', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'disconnect' }) });
      this.setState({ waStatus: 'disconnected', waQR: null, waModal: false });
      this.stopWAPolling();
    } catch (err) { alert('Error: ' + err.message); }
  };
  toggleWABot = async () => {
    try {
      const resp = await this.apiFetch('/api/whatsapp-status', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'bot-toggle', enabled: !this.state.waBotEnabled }) });
      const data = await resp.json();
      this.setState({ waBotEnabled: data.botEnabled });
    } catch (err) { alert('Error: ' + err.message); }
  };
  fetchBotLog = async () => {
    try {
      const resp = await this.apiFetch('/api/whatsapp-status', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'bot-log' }) });
      const data = await resp.json();
      this.setState({ waBotLog: data.log || [] });
    } catch {}
  };
  sendWAReminders = async () => {
    if (!confirm('Send reminders to all overdue customers?\nتمام بقایا گاہکوں کو یاد دہانی بھیجیں؟')) return;
    this.setState({ waReminding: true });
    try {
      const resp = await this.apiFetch('/api/whatsapp-status', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'send-reminders' }) });
      const data = await resp.json();
      alert('Sent: ' + (data.sent || 0) + ' | Failed: ' + (data.failed || 0) + '\nبھیجے: ' + (data.sent || 0) + ' | ناکام: ' + (data.failed || 0));
    } catch (err) { alert('Error: ' + err.message); }
    this.setState({ waReminding: false });
  };
  openInvoiceModal = (person) => {
    const items = [{ desc: '', qty: 1, price: '', productId: '' }];
    this.setState({ invoiceModal: { open: true, person: person || '', items, note: '', date: this.todayStr() } });
  };
  closeInvoiceModal = () => this.setState({ invoiceModal: { ...this.state.invoiceModal, open: false } });
  addInvoiceItem = () => {
    const m = this.state.invoiceModal;
    this.setState({ invoiceModal: { ...m, items: [...m.items, { desc: '', qty: 1, price: '', productId: '' }] } });
  };
  removeInvoiceItem = (idx) => {
    const m = this.state.invoiceModal;
    if (m.items.length <= 1) return;
    this.setState({ invoiceModal: { ...m, items: m.items.filter((_, i) => i !== idx) } });
  };
  setInvoiceItem = (idx, key, val) => {
    const m = this.state.invoiceModal;
    const items = m.items.map((it, i) => i === idx ? { ...it, [key]: val } : it);
    this.setState({ invoiceModal: { ...m, items } });
  };
  selectInvoiceProduct = (idx, productId) => {
    const p = this.activeProducts().find(x => x.id === productId);
    if (!p) return;
    const m = this.state.invoiceModal;
    const items = m.items.map((it, i) => i === idx ? { ...it, productId, desc: p.name, price: String(p.price) } : it);
    this.setState({ invoiceModal: { ...m, items } });
  };
  saveInvoice = () => {
    const m = this.state.invoiceModal;
    if (!m.person.trim()) { alert('Enter person name / نام درج کریں'); return; }
    const validItems = m.items.filter(it => it.desc && parseFloat(it.price) > 0);
    if (validItems.length === 0) { alert('Add at least one item / کم از کم ایک آئٹم شامل کریں'); return; }
    const total = validItems.reduce((s, it) => s + (parseFloat(it.price) || 0) * (parseInt(it.qty) || 1), 0);
    const invNum = (this.state.invoices.length + 1).toString().padStart(3, '0');
    const invoice = {
      id: 'inv_' + Date.now().toString(36),
      number: 'INV-' + new Date().getFullYear() + '-' + invNum,
      person: m.person.trim(),
      items: validItems.map(it => ({ desc: it.desc, qty: parseInt(it.qty) || 1, price: parseFloat(it.price) || 0, productId: it.productId || null })),
      total,
      note: m.note,
      date: m.date,
      shopName: this.state.settings.shopName || this.state.settings.businessName || 'Shop',
    };
    const udpiEntries = [...(this.state.udpiEntries || [])];
    udpiEntries.push({ id: 'udpi_' + Date.now().toString(36), direction: 'lent', amount: total, person: m.person.trim(), accountId: '', note: 'Invoice ' + invoice.number, date: m.date, returned: false, invoiceId: invoice.id });
    this.setState({ invoices: [...this.state.invoices, invoice], udpiEntries, invoiceModal: { ...m, open: false }, invoiceView: invoice.id });
  };
  shareInvoiceWhatsApp = (inv) => {
    const lines = [
      '📄 *' + inv.number + '*',
      '*' + (inv.shopName || 'Shop') + '*',
      '📅 ' + new Date(inv.date + 'T00:00:00').toLocaleDateString('en', { day: '2-digit', month: 'short', year: 'numeric' }),
      '',
      '*Bill To:* ' + inv.person,
      '─────────────',
    ];
    inv.items.forEach((it, i) => {
      lines.push((i + 1) + '. ' + it.desc + ' x' + it.qty + ' = ' + this.fmtPKR(it.price * it.qty));
    });
    lines.push('─────────────');
    lines.push('*Total: ' + this.fmtPKR(inv.total) + '*');
    if (inv.note) lines.push('\n📝 ' + inv.note);
    lines.push('\nشکریہ 🙏');
    const msg = encodeURIComponent(lines.join('\n'));
    window.open('https://wa.me/?text=' + msg, '_blank');
  };

  activeStaff() { return (this.state.staff || []).filter(s => !s._deleted); }
  sellerNames() {
    const me = this.state.me && this.state.me.name;
    const names = [this.state.settings.ownerName || 'Owner', me, ...this.activeStaff().map(s => s.name), ...this.activePlans().map(p => p.soldBy)];
    return [...new Set(names.filter(Boolean).map(n => String(n).trim()).filter(Boolean))];
  }
  defaultSeller() {
    const me = this.state.me;
    return me && me.role === 'salesman' && me.name ? me.name : '';
  }
  sellerSelect(value, onChange, style) {
    const h = this.h;
    return h('select', { value: value || '', onChange: e => onChange(e.target.value), style }, h('option', { value: '' }, '— Not set —'), this.sellerNames().map(n => h('option', { key: n, value: n }, n)));
  }

  openStaffModal = (editId) => {
    if (editId) {
      const s = this.activeStaff().find(x => x.id === editId);
      if (!s) return;
      const lg = this._isOwner() ? this._loginOf(editId) : null;
      const edit = lg ? { username: lg.username, password: '', pin: '', removePin: false, hasPin: lg.hasPin, role: lg.role, modules: lg.modules || [] } : null;
      this.requirePin(() => this.setState({ staffModal: { open: true, editId, name: s.name, phone: s.phone || '', role: s.role || '', salary: String(s.salary || ''), joinDate: s.joinDate || '', giveLogin: false, login: newLogin(), edit, busy: false } }));
    } else {
      this.setState({ staffModal: { open: true, editId: null, name: '', phone: '', role: '', salary: '', joinDate: this.todayStr(), giveLogin: false, login: newLogin(), busy: false } });
    }
  };
  closeStaffModal = () => this.setState({ staffModal: { ...this.state.staffModal, open: false } });
  saveStaff = async () => {
    const m = this.state.staffModal;
    const name = m.name.trim();
    if (!name) { alert('Enter staff name / نام درج کریں'); return; }
    if (m.editId) {
      const old = this.activeStaff().find(x => x.id === m.editId);
      const lg = this._isOwner() ? this._loginOf(m.editId) : null;
      const E = lg && m.edit;
      const L = !lg && m.giveLogin ? m.login : null;
      const newPin = (E || L || {}).pin;
      if (newPin && !/^\d{4,6}$/.test(newPin)) { alert('PIN: 4 to 6 digits'); return; }
      let role = m.role;
      if (E || L) {
        this.setState({ staffModal: { ...m, busy: true } });
        try {
          if (E) {
            const p = (b) => this.staffPost({ userId: lg.user_id, ...b });
            if (E.username.trim().toLowerCase() !== lg.username) await p({ action: 'username', username: E.username });
            if (E.password) await p({ action: 'password', password: E.password });
            if (E.pin) await p({ action: 'pin', pin: E.pin });
            else if (E.removePin) await p({ action: 'pin', pin: '' });
            if (E.role !== lg.role || E.modules.join() !== (lg.modules || []).join()) await p({ action: 'access', role: E.role, modules: E.modules });
          } else {
            await this.staffPost({ action: 'create', name, staffId: m.editId, ...L });
            if (!role.trim()) role = ROLE_LABEL[L.role] || '';
          }
        } catch (e) { alert(e.message); this.setState({ staffModal: { ...this.state.staffModal, busy: false } }); this.loadStaffLogins(); return; }
      }
      if (lg && old && old.name !== name) await this.staffPost({ action: 'link', userId: lg.user_id, staffId: m.editId, name }).catch(() => {});
      const staff = (this.state.staff || []).map(s => s.id === m.editId ? { ...s, name, phone: m.phone, role, salary: parseFloat(m.salary) || 0, joinDate: m.joinDate } : s);
      this.setState({ staff, staffModal: { ...this.state.staffModal, open: false, busy: false } });
      if (lg || L) this.loadStaffLogins();
      return;
    }
    const id = 'stf_' + Date.now().toString(36);
    let role = m.role;
    if (m.giveLogin) {
      const L = m.login;
      if (L.pin && !/^\d{4,6}$/.test(L.pin)) { alert('PIN: 4 to 6 digits'); return; }
      this.setState({ staffModal: { ...m, busy: true } });
      try { await this.staffPost({ action: 'create', name, staffId: id, ...L }); }
      catch (e) { alert(e.message); this.setState({ staffModal: { ...this.state.staffModal, busy: false } }); return; }
      if (!role.trim()) role = ROLE_LABEL[L.role] || '';
      this.loadStaffLogins();
    }
    const s = { id, name, phone: m.phone, role, salary: parseFloat(m.salary) || 0, joinDate: m.joinDate, attendance: {}, salaryPayments: [] };
    this.setState({ staff: [s, ...(this.state.staff || [])], staffModal: { ...this.state.staffModal, open: false, busy: false } });
  };
  // A login made before staff and logins were one place: give it a staff profile.
  adoptLogin = (lg) => {
    const s = { id: 'stf_' + Date.now().toString(36), name: lg.name || lg.username, phone: '', role: ROLE_LABEL[lg.role] || '', salary: 0, joinDate: this.todayStr(), attendance: {}, salaryPayments: [] };
    this.setState({ staff: [s, ...(this.state.staff || [])], staffView: s.id });
    this.staffPost({ action: 'link', userId: lg.user_id, staffId: s.id }).then(this.loadStaffLogins).catch(e => alert(e.message));
  };
  deleteStaff = (id) => {
    const lg = this._loginOf(id);
    const live = lg && lg.active;
    if (!confirm('Delete this staff member?' + (live ? '\nTheir login @' + lg.username + ' will be disabled too.' : '') + '\nکیا آپ یہ ملازم ڈیلیٹ کرنا چاہتے ہیں؟')) return;
    this.setState({ staff: (this.state.staff || []).map(s => s.id === id ? { ...s, _deleted: true } : s), staffModal: { ...this.state.staffModal, open: false }, staffView: null });
    if (live) this.staffPost({ action: 'disable', userId: lg.user_id }).then(this.loadStaffLogins).catch(e => alert(e.message));
  };
  markAttendance = (staffId, date, status) => {
    const staff = (this.state.staff || []).map(s => {
      if (s.id !== staffId) return s;
      const att = { ...(s.attendance || {}) };
      att[date] = status;
      return { ...s, attendance: att };
    });
    this.setState({ staff });
  };
  openSalaryModal = (staffId) => {
    const s = this.activeStaff().find(x => x.id === staffId);
    if (!s) return;
    const now = new Date();
    const month = now.getFullYear() + '-' + String(now.getMonth() + 1).padStart(2, '0');
    const accs = this.getAccounts();
    this.setState({ salaryModal: { open: true, staffId, month, amount: String(s.salary || ''), advance: '0', accountId: accs.length > 0 ? accs[0].id : '', note: '' } });
  };
  closeSalaryModal = () => this.setState({ salaryModal: { ...this.state.salaryModal, open: false } });
  paySalary = () => {
    const m = this.state.salaryModal;
    const amount = parseFloat(m.amount) || 0;
    const advance = parseFloat(m.advance) || 0;
    if (amount <= 0) { alert('Enter salary amount'); return; }
    const net = Math.max(0, amount - advance);
    const s = this.activeStaff().find(x => x.id === m.staffId);
    if (!s) return;
    const payment = { id: 'sp_' + Date.now().toString(36), month: m.month, gross: amount, advance, net, date: this.todayStr(), accountId: m.accountId, note: m.note };
    const staff = (this.state.staff || []).map(st => st.id === m.staffId ? { ...st, salaryPayments: [...(st.salaryPayments || []), payment] } : st);
    const ledger = [...(this.state.ledger || [])];
    ledger.unshift({ id: 'le_' + Date.now().toString(36), type: 'expense', amount: net, accountId: m.accountId, category: 'Salary', note: s.name + ' — ' + m.month + (advance > 0 ? ' (advance: ' + this.fmtPKR(advance) + ')' : ''), date: this.todayStr() });
    this.setState({ staff, ledger, salaryModal: { ...m, open: false } });
  };

  exportAllData = () => {
    const { customers, products, plans, settings, ledger, udpiEntries, invoices, staff } = this.state;
    const d = { customers, products, plans, settings, ledger: ledger || [], udpiEntries: udpiEntries || [], invoices: invoices || [], staff: staff || [], exportedAt: new Date().toISOString(), app: 'Aqsat', v: '2.0' };
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify(d, null, 2)], { type: 'application/json' }));
    a.download = 'aqsat-backup-' + this.todayStr() + '.json';
    document.body.appendChild(a); a.click(); document.body.removeChild(a);
  };

  // Cash actually received for an installment. A customer paying 6,000 against an
  // 8,000 installment records amountPaid 6000; counting the face value instead
  // silently writes off the 2,000 shortfall.
  _cashPaid(s) { return s && s.amountPaid != null ? s.amountPaid : (s ? s.amount || 0 : 0); }

  planStats(pl) {
    const paid = pl.schedule.filter(s => s.paid);
    const paidAmount = paid.reduce((a, s) => a + this._cashPaid(s), 0) + pl.down;
    const total = pl.schedule.reduce((a, s) => a + s.amount, 0) + pl.down;
    const remaining = total - paidAmount;
    const next = pl.schedule.find(s => !s.paid);
    const overdue = pl.schedule.filter(s => !s.paid && this.dayDiff(s.dueDate) < 0);
    const lateFees = overdue.reduce((a, s) => a + this.computeLateFee(s, pl), 0);
    return { paid, paidAmount, total, remaining, next, overdue, lateFees, progress: total ? paidAmount / total : 0 };
  }

  customerStats(cId) {
    const cPlans = this.activePlans().filter(p => p.customerId === cId).sort((a, b) => (b.id || '').localeCompare(a.id || ''));
    let total = 0, paid = 0, overdue = 0;
    cPlans.forEach(pl => {
      const st = this.planStats(pl);
      total += st.total; paid += st.paidAmount;
      overdue += st.overdue.reduce((a, s) => a + s.amount, 0);
    });
    return { plans: cPlans, total, paid, remaining: total - paid, overdue };
  }

  requirePin = (action) => {
    // Salesman logins never get past an owner gate on their own.
    if (!this.state.savedPin && this._isSalesman()) { alert('Owner only — ask the owner to do this.\nیہ صرف مالک کر سکتا ہے۔'); return; }
    if (!this.state.savedPin || (this._pinSkip && !this._isSalesman()) || (this._isStaff() && !this._isSalesman())) { action(); return; }
    this.setState({ pinModal: { open: true, callback: action, error: '' }, pinModalInput: '' });
  };
  submitPinModal = () => {
    const pm = this.state.pinModal;
    const expected = pm.isResetPin ? (this.state.settings.resetPin || '') : this.state.savedPin;
    if (this.state.pinModalInput === expected) {
      const cb = pm.callback;
      this.setState({ pinModal: { open: false, callback: null, error: '' }, pinModalInput: '' }, () => { if (cb) cb(); });
    } else {
      this.setState({ pinModal: { ...pm, error: 'Wrong PIN / غلط PIN' }, pinModalInput: '' });
    }
  };
  closePinModal = () => this.setState({ pinModal: { open: false, callback: null, error: '' }, pinModalInput: '' });
  pinModalKey = (k) => {
    if (k === 'del') {
      this.setState(s => ({ pinModalInput: s.pinModalInput.slice(0, -1) }));
    } else if (this.state.pinModalInput.length < 6) {
      this.setState(s => {
        const pm = s.pinModal;
        const expectedLen = pm.isResetPin ? (s.settings.resetPin || '').length : s.savedPin.length;
        const next = s.pinModalInput + k;
        if (next.length === expectedLen) {
          setTimeout(() => this.submitPinModal(), 150);
        }
        return { pinModalInput: next, pinModal: { ...pm, error: '' } };
      });
    }
  };

  go = (route, params = {}) => {
    if (!this.canRoute(route)) return;
    const guarded = ['settings', 'newplan'];
    if (guarded.includes(route) && (this.state.savedPin || (route === 'settings' && this._isSalesman()))) {
      this.requirePin(() => { this.setState({ route, routeParams: params }); if (typeof window !== 'undefined') window.scrollTo(0, 0); });
      return;
    }
    this.setState({ route, routeParams: params });
    if (typeof window !== 'undefined') window.scrollTo(0, 0);
  }

  openPayment = (planId, installmentN) => {
    const pl = this.state.plans.find(p => p.id === planId);
    if (!pl) return;
    const s = pl.schedule.find(x => x.n === installmentN) || pl.schedule.find(x => !x.paid);
    // Only preselect an account that is still in the list: a plan made with an
    // account that has since gone would otherwise file the payment under it
    // with no button lit and no way to see it.
    const accs = this.getAccounts();
    this.setState({ paymentModalOpen: true, paymentContext: { planId, installmentN: s ? s.n : null }, paymentAmount: s ? String(s.amount) : '', paymentAccountId: [s && s.accountId, pl.accountId].find(id => id && accs.some(a => a.id === id)) || (accs.length > 0 ? accs[0].id : '') });
  }
  closePayment = () => this.setState({ paymentModalOpen: false, paymentContext: null });
  confirmPayment = () => {
    const ctx = this.state.paymentContext;
    const today = this.todayStr();
    const amountCollected = parseFloat(this.state.paymentAmount) || 0;
    const accId = this.state.paymentAccountId;
    const plans = this.state.plans.map(pl => {
      if (pl.id !== ctx.planId) return pl;
      const schedule = pl.schedule.map(s => s.n === ctx.installmentN
        ? { ...s, paid: true, paidDate: ctx.isEdit ? (s.paidDate || today) : today, amountPaid: amountCollected || s.amount, lateFeeCharged: ctx.isEdit ? s.lateFeeCharged : this.computeLateFee(s, pl), accountId: accId || undefined }
        : s);
      const allPaid = schedule.every(s => s.paid);
      return { ...pl, schedule, status: allPaid ? 'completed' : pl.status };
    });
    this._queuePoke(ctx.planId);
    const pl = plans.find(p => p.id === ctx.planId);
    const customer = this.state.customers.find(c => c.id === pl.customerId);
    const product = this.state.products.find(p => p.id === pl.productId);
    const s = pl.schedule.find(x => x.n === ctx.installmentN);
    const acc = this.getAccounts().find(a => a.id === accId);
    if (ctx.isEdit) {
      this.setState({ plans, paymentModalOpen: false });
    } else {
      this.setState({ plans, paymentModalOpen: false, receiptOpen: true, receiptData: { receiptNo: 'RCP-' + Date.now().toString().slice(-6), customer, product, plan: pl, installment: s, date: today, amountCollected: amountCollected || s.amount, accountName: acc ? acc.emoji + ' ' + acc.name : '' } });
    }
  }
  // Payment changes wake the plan's locked phone, but only after they are in the
  // cloud — otherwise the phone would check in and still see the old schedule.
  _queuePoke = (planId) => { (this._pokePlans = this._pokePlans || new Set()).add(planId); };
  _flushPokes = () => {
    if (!this._pokePlans || !this._pokePlans.size) return;
    const planIds = Array.from(this._pokePlans);
    this._pokePlans.clear();
    this.apiFetch('/api/device/poke', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ planIds }) }).catch(() => {});
  };
  closeReceipt = () => this.setState({ receiptOpen: false, receiptData: null });

  undoPayment = (planId, installmentN) => {
    this.requirePin(() => {
      if (!confirm('Undo payment for installment #' + installmentN + '?\nقسط نمبر ' + installmentN + ' کی ادائیگی واپس کریں؟')) return;
      this._queuePoke(planId);
      const plans = this.state.plans.map(pl => {
        if (pl.id !== planId) return pl;
        const schedule = pl.schedule.map(s => s.n === installmentN
          ? { ...s, paid: false, paidDate: undefined, amountPaid: undefined, lateFeeCharged: undefined, accountId: undefined }
          : s);
        return { ...pl, schedule, status: 'active' };
      });
      this.setState({ plans });
    });
  }

  editPayment = (planId, installmentN) => {
    const pl = this.state.plans.find(p => p.id === planId);
    if (!pl) return;
    const s = pl.schedule.find(x => x.n === installmentN);
    if (!s || !s.paid) return;
    const accs = this.getAccounts();
    this.requirePin(() => {
      this.setState({
        paymentModalOpen: true,
        paymentContext: { planId, installmentN, isEdit: true },
        paymentAmount: String(s.amountPaid || s.amount),
        paymentAccountId: s.accountId || (accs.length > 0 ? accs[0].id : ''),
      });
    });
  }

  createPlan = () => {
    const np = this.state.newPlan;
    if (!np.customerId) { alert('Please select a customer'); return; }
    if (!np.productId) { alert('Please select a product'); return; }
    if (!np.accountId) { alert('Please select an account\nاکاؤنٹ منتخب کریں'); return; }
    const product = this.state.products.find(p => p.id === np.productId);
    const total = parseFloat(np.totalPrice) || product.price;
    const down = parseFloat(np.downPayment) || 0;
    const financed = Math.max(0, total - down);
    const directAmt = parseFloat(np.interestAmount);
    const hasDirect = np.interestAmount !== '' && np.interestAmount != null && !isNaN(directAmt);
    const rawPct = Math.min(parseFloat(np.interest) || 0, 100);
    // Direct profit amount is the source of truth when entered; else derive from markup %.
    const profit = Math.max(0, hasDirect ? directAmt : financed * rawPct / 100);
    // Store full-precision percentage so profitOf reproduces the exact profit amount.
    const profitPct = financed > 0 ? (profit / financed) * 100 : 0;
    const total2Pay = Math.max(0, financed + profit);
    const installAmt = parseFloat(np.installmentAmount) || 0;
    const fixedMonths = parseInt(np.customMonths || np.months) || 6;
    const start = new Date(np.startDate || new Date());
    const schedule = [];
    const freqDays = this._freqDays(np.frequencyDays);
    if (installAmt > 0) {
      if (total2Pay === 0) { alert('Total payable is 0 — check sale price and down payment'); return; }
      let remaining = total2Pay;
      let i = 0;
      while (remaining > 0.5 && i < 999) {
        const d = new Date(start);
        if (np.frequency === 'days') d.setDate(d.getDate() + i * freqDays);
        else d.setMonth(d.getMonth() + i);
        const amt = Math.min(Math.round(remaining), installAmt);
        schedule.push({ n: i + 1, dueDate: this._localDateStr(d), amount: amt, paid: false, paidDate: null });
        remaining -= amt;
        i++;
      }
    } else {
      const equalAmt = fixedMonths > 0 ? Math.round(total2Pay / fixedMonths) : 0;
      for (let i = 0; i < fixedMonths; i++) {
        const d = new Date(start);
        if (np.frequency === 'days') d.setDate(d.getDate() + i * freqDays);
        else d.setMonth(d.getMonth() + i);
        // Last installment absorbs the rounding remainder so the schedule sums to total2Pay exactly.
        const amount = i === fixedMonths - 1 ? Math.round(total2Pay - equalAmt * (fixedMonths - 1)) : equalAmt;
        schedule.push({ n: i + 1, dueDate: this._localDateStr(d), amount, paid: false, paidDate: null });
      }
    }
    const months = schedule.length;
    if (months > 24 && !confirm(months + ' installments — is this correct?\n' + months + ' اقساط — کیا یہ درست ہے؟')) return;
    const monthly = installAmt > 0 ? installAmt : (months > 0 ? Math.round(total2Pay / months) : 0);
    const voucherSeq = (this.state.plans.length + 1).toString().padStart(3, '0');
    const voucherNo = 'VCH-' + new Date().getFullYear() + '-' + voucherSeq;
    const plan = { id: 'pl_' + Date.now().toString(36), voucherNo, customerId: np.customerId, productId: np.productId, total, down, months, interest: profitPct, monthly, installmentAmount: installAmt, startDate: this._localDateStr(start), status: 'active', schedule, imei: np.imei, chassisNo: np.chassisNo, engineNo: np.engineNo, serialNo: np.serialNo, frequency: np.frequency, frequencyDays: freqDays, accountId: np.accountId, soldBy: (np.soldBy !== undefined ? np.soldBy : this.defaultSeller()) || '', lateFee: { graceDays: parseInt(np.graceDays) || 0, lateFeeFlat: parseFloat(np.lateFeeFlat) || 0, lateFeePerDay: parseFloat(np.lateFeePerDay) || 0, maxLateFee: this.state.settings.maxLateFee } };
    const customer = this.state.customers.find(c => c.id === np.customerId);
    const custName = customer ? customer.name : '';
    const prodName = product ? product.name : '';
    const today = this.todayStr();
    const ledger = [...(this.state.ledger || [])];
    ledger.unshift({ id: 'le_' + Date.now().toString(36), type: 'expense', amount: total, accountId: np.accountId, category: 'Product Cost', note: prodName + ' — ' + custName + ' (' + voucherNo + ')', date: today, planRef: plan.id });
    if (down > 0) {
      ledger.unshift({ id: 'le_' + (Date.now() + 1).toString(36), type: 'income', amount: down, accountId: np.accountId, category: 'Down Payment', note: prodName + ' — ' + custName + ' (' + voucherNo + ')', date: today, planRef: plan.id });
    }
    const updProducts = this.state.products.map(p => p.id === np.productId && p.stock > 0 ? { ...p, stock: p.stock - 1 } : p);
    this.setState({ plans: [plan, ...this.state.plans], ledger, products: updProducts, newPlan: { customerId: '', productId: '', totalPrice: '', downPayment: '', months: 6, customMonths: '', installmentAmount: '', interestType: 'percent', interest: 12, interestAmount: '', startDate: this.todayStr(), graceDays: 0, lateFeeFlat: 0, lateFeePerDay: 0, imei: '', chassisNo: '', engineNo: '', serialNo: '', frequency: 'monthly', frequencyDays: 30, accountId: '' } });
    this.go('customer', { id: np.customerId });
  };

  openAddCustomer = () => this.setState({ addCustomerOpen: true, addCustomerStep: 1 });
  closeAddCustomer = () => this.setState({ addCustomerOpen: false });
  setNc = (k, v) => this.setState({ newCustomer: { ...this.state.newCustomer, [k]: v } });
  addNcDoc = (kind, files) => {
    const fs = Array.from(files || []).map(f => ({ name: f.name, kind, size: f.size, type: f.type }));
    this.setState({ newCustomer: { ...this.state.newCustomer, documents: [...this.state.newCustomer.documents, ...fs] } });
  };
  removeNcDoc = (i) => {
    const docs = this.state.newCustomer.documents.filter((_, idx) => idx !== i);
    this.setState({ newCustomer: { ...this.state.newCustomer, documents: docs } });
  };
  saveNewCustomer = () => {
    const nc = this.state.newCustomer;
    if (!nc.name || !nc.phone) { alert('Please enter name and phone'); return; }
    const initials = nc.name.split(' ').map(s => s[0]).slice(0, 2).join('').toUpperCase() || 'NC';
    const colors = ['#e7dcc4','#f5d4c0','#cfe4d3','#e0d4f0','#f3dfb8','#d4e6ec','#e7c9c3','#d1dfe7'];
    const c = { id: 'c' + (this.state.customers.length + 1) + '_' + Date.now().toString(36).slice(-4), name: nc.name, nameUr: nc.nameUr || nc.name, phone: nc.phone, altPhone: nc.altPhone, cnic: nc.cnic, dob: nc.dob, fatherName: nc.fatherName, occupation: nc.occupation, monthlyIncome: nc.monthlyIncome, address: nc.address, city: nc.city, area: nc.area || nc.city, guarantor: { name: nc.guarantorName, phone: nc.guarantorPhone, cnic: nc.guarantorCnic, relation: nc.guarantorRelation }, notes: nc.notes, documents: nc.documents, joined: this.todayStr(), avatar: initials, color: colors[this.state.customers.length % colors.length] };
    this.setState({ customers: [c, ...this.state.customers], addCustomerOpen: false, newCustomer: { name: '', nameUr: '', phone: '', altPhone: '', cnic: '', dob: '', fatherName: '', occupation: '', monthlyIncome: '', address: '', city: '', area: '', guarantorName: '', guarantorPhone: '', guarantorCnic: '', guarantorRelation: '', notes: '', documents: [] }, addCustomerStep: 1 });
    this.go('customer', { id: c.id });
  };
  updateProduct = (id, patch) => this.setState({ products: this.state.products.map(p => p.id === id ? { ...p, ...patch } : p) });
  updateCustomer = (id, patch) => this.setState({ customers: this.state.customers.map(c => c.id === id ? { ...c, ...patch } : c) });
  openEditCustomer = (id) => {
    const c = this.state.customers.find(x => x.id === id);
    if (!c) return;
    const g = c.guarantor || {};
    this.requirePin(() => this.setState({ editCustomerModal: { open: true, id, step: 1, name: c.name, nameUr: c.nameUr || '', fatherName: c.fatherName || '', dob: c.dob || '', cnic: c.cnic || '', phone: c.phone || '', altPhone: c.altPhone || '', occupation: c.occupation || '', monthlyIncome: c.monthlyIncome || '', address: c.address || '', area: c.area || '', city: c.city || '', notes: c.notes || '', guarantorName: g.name || '', guarantorPhone: g.phone || '', guarantorCnic: g.cnic || '', guarantorRelation: g.relation || '', documents: c.documents || [] } }));
  };
  closeEditCustomer = () => this.setState({ editCustomerModal: { open: false } });
  saveEditCustomer = () => {
    const ec = this.state.editCustomerModal;
    if (!ec.name || !ec.phone) { alert('Please enter name and phone'); return; }
    this.updateCustomer(ec.id, { name: ec.name, nameUr: ec.nameUr || ec.name, fatherName: ec.fatherName, dob: ec.dob, cnic: ec.cnic, phone: ec.phone, altPhone: ec.altPhone, occupation: ec.occupation, monthlyIncome: ec.monthlyIncome, address: ec.address, area: ec.area || ec.city, city: ec.city, notes: ec.notes, guarantor: { name: ec.guarantorName, phone: ec.guarantorPhone, cnic: ec.guarantorCnic, relation: ec.guarantorRelation }, documents: ec.documents || [] });
    this.closeEditCustomer();
  };
  deleteCustomer = (id) => {
    this.requirePin(() => {
      const c = this.state.customers.find(x => x.id === id);
      const plans = this.activePlans().filter(pl => pl.customerId === id);
      const activePlans = plans.filter(pl => pl.status === 'active');
      const msg = activePlans.length > 0
        ? 'WARNING: ' + (c ? c.name : 'Customer') + ' has ' + activePlans.length + ' active plan(s)!\nDelete customer AND all their ' + plans.length + ' plan(s)?\n\nخبردار: ' + activePlans.length + ' فعال پلان ہیں!\nگاہک اور تمام ' + plans.length + ' پلان حذف کریں؟'
        : 'Delete ' + (c ? c.name : 'this customer') + '?\nکیا آپ ' + (c ? c.name : 'یہ گاہک') + ' ڈیلیٹ کرنا چاہتے ہیں؟';
      if (!confirm(msg)) return;
      const customers = this.state.customers.map(x => x.id === id ? { ...x, _deleted: true } : x);
      const updatedPlans = (this.state.plans || []).map(pl => pl.customerId === id ? { ...pl, _deleted: true } : pl);
      this.setState({ customers, plans: updatedPlans });
      this.closeEditCustomer();
      this.go('customers');
    });
  };

  waLink = (phone, name, amount, dueDate) => {
    const num = this._waPhone(phone);
    const msg = `Assalam-o-Alaikum ${name}! Aapki qist ${this.fmtPKR(amount)} ki due date ${this.fmtDate(dueDate)} hai. Meherbani farma kar waqt par ada kar dain. Shukriya — ${this.state.settings.businessName || 'Aqsat'}`;
    return `https://wa.me/${num}?text=${encodeURIComponent(msg)}`;
  };

  waPlanLink = (c, p, pl, next) => {
    const biz = this.state.settings.businessName || 'Aqsat';
    const num = this._waPhone(c && c.phone);
    const today = new Date();
    const due = new Date(next.dueDate);
    const daysLeft = Math.round((due - today) / 86400000);
    const urgency = daysLeft < 0 ? `(${Math.abs(daysLeft)} دن تاخیر ہو چکی ہے)` : daysLeft === 0 ? '(آج آخری دن ہے)' : `(${daysLeft} دن باقی ہیں)`;
    const msg = `السلام وعلیکم ${c ? c.name : ''}! 🙏\n\n${biz} کی طرف سے یاد دہانی:\n\n📦 ${p ? p.name : 'پروڈکٹ'}\n💳 قسط نمبر: ${next.n} / ${pl.months}\n💰 رقم: ${this.fmtPKR(next.amount)}\n📅 تاریخ: ${this.fmtDate(next.dueDate)} ${urgency}\n🔖 وچر: ${pl.voucherNo || '—'}\n\nبراہ کرم بروقت ادائیگی کریں۔\nشکریہ 🙏`;
    return `https://wa.me/${num}?text=${encodeURIComponent(msg)}`;
  };

  sendInstallmentReminder = async (customer, plan, product, installment) => {
    if (!customer.phone) { alert('No phone number for ' + customer.name); return; }
    const biz = this.state.settings.businessName || 'Aqsat';
    const today = new Date();
    const due = new Date(installment.dueDate);
    const daysLeft = Math.round((due - today) / 86400000);
    const urgency = daysLeft < 0 ? '(' + Math.abs(daysLeft) + ' دن تاخیر ہو چکی ہے)' : daysLeft === 0 ? '(آج آخری دن ہے)' : '(' + daysLeft + ' دن باقی ہیں)';
    const msg = 'السلام وعلیکم ' + customer.name + '! 🙏\n\n' + biz + ' کی طرف سے یاد دہانی:\n\n📦 ' + (product ? product.name : 'پروڈکٹ') + '\n💳 قسط نمبر: ' + installment.n + ' / ' + plan.months + '\n💰 رقم: ' + this.fmtPKR(installment.amount) + '\n📅 تاریخ: ' + this.fmtDate(installment.dueDate) + ' ' + urgency + '\n🔖 وچر: ' + (plan.voucherNo || '—') + '\n\nبراہ کرم بروقت ادائیگی کریں۔\nشکریہ 🙏';
    const result = await this.sendWhatsAppAPI(customer.phone, msg);
    if (result.ok) alert('✓ Reminder sent to ' + customer.name + '!');
    else if (result.error) {
      if (result.error.includes('not connected')) { alert('WhatsApp not connected.\nGo to Udhar Book → tap WA button to scan QR.\n\nواٹس ایپ منسلک نہیں۔'); }
      else alert('Failed: ' + result.error);
    }
  };
  sendAllInstallmentReminders = async () => {
    let overdueList = [];
    this.activePlans().forEach(pl => {
      const c = this.state.customers.find(x => x.id === pl.customerId);
      const p = this._planProduct(pl);
      if (!c || !c.phone) return;
      pl.schedule.forEach(s => { const diff = this.dayDiff(s.dueDate); if (!s.paid && diff < 0) overdueList.push({ pl, s, c, p, diff }); });
    });
    if (overdueList.length === 0) { alert('No overdue installments with phone numbers.'); return; }
    if (!confirm('Send WhatsApp reminders to ' + overdueList.length + ' overdue installments?\n\n' + overdueList.length + ' واجب المعیاد اقساط کو واٹس ایپ ریمائنڈر بھیجیں؟')) return;
    this.setState({ installmentAutoSending: true });
    let sent = 0, failed = 0;
    for (const r of overdueList) {
      const result = await this.sendWhatsAppAPI(r.c.phone, 'السلام وعلیکم ' + r.c.name + '! 🙏\n\n' + (this.state.settings.businessName || 'Aqsat') + ' کی طرف سے یاد دہانی:\n\n📦 ' + (r.p ? r.p.name : 'پروڈکٹ') + '\n💳 قسط نمبر: ' + r.s.n + ' / ' + r.pl.months + '\n💰 رقم: ' + this.fmtPKR(r.s.amount) + '\n📅 تاریخ: ' + this.fmtDate(r.s.dueDate) + ' (' + Math.abs(r.diff) + ' دن تاخیر)\n\nبراہ کرم بروقت ادائیگی کریں۔\nشکریہ 🙏');
      if (result.ok) sent++; else failed++;
      if (overdueList.indexOf(r) < overdueList.length - 1) await new Promise(res => setTimeout(res, 2000));
    }
    this.setState({ installmentAutoSending: false });
    alert('Auto Reminders Done!\n\n✓ Sent: ' + sent + (failed > 0 ? '\n✕ Failed: ' + failed : '') + '\n\nTotal: ' + overdueList.length);
  };
  getPortalLink = (phone) => {
    const base = typeof window !== 'undefined' ? window.location.origin : '';
    return base + '/portal?phone=' + (phone || '').replace(/[^0-9]/g, '');
  };
  sharePortalLink = async (customer) => {
    if (!customer.phone) { alert('No phone number for ' + customer.name); return; }
    const link = this.getPortalLink(customer.phone);
    const biz = this.state.settings.businessName || 'Aqsat';
    const msg = 'السلام وعلیکم ' + customer.name + '! 🙏\n\n' + biz + ' کی طرف سے آپ کا کسٹمر پورٹل:\n\n🔗 ' + link + '\n\nاس لنک سے آپ اپنی اقساط کی تفصیلات دیکھ سکتے ہیں:\n• قسطوں کی رقم اور تاریخیں\n• ادائیگی کی حالت\n• باقی رقم\n\nشکریہ 🙏';
    const result = await this.sendWhatsAppAPI(customer.phone, msg);
    if (result.ok) alert('✓ Portal link sent to ' + customer.name + '!');
    else {
      const waNum = '92' + customer.phone.replace(/\D/g, '').replace(/^0/, '');
      window.open('https://wa.me/' + waNum + '?text=' + encodeURIComponent(msg), '_blank');
    }
  };
  copyPortalLink = (phone) => {
    const link = this.getPortalLink(phone);
    if (navigator.clipboard) { navigator.clipboard.writeText(link).then(() => alert('Portal link copied!\nپورٹل لنک کاپی ہو گیا')); }
    else { prompt('Copy this link:', link); }
  };
  exportBackup = () => {
    const data = { customers: this.state.customers, products: this.state.products, plans: this.state.plans, settings: this.state.settings, ledger: this.state.ledger || [], udpiEntries: this.state.udpiEntries || [], invoices: this.state.invoices || [], staff: this.state.staff || [], exportedAt: new Date().toISOString(), version: 2 };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `aqsat-backup-${this.todayStr()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  importBackup = (file) => {
    if (!file) return;
    const doImport = () => {
      const reader = new FileReader();
      reader.onload = (e) => {
        try {
          const d = JSON.parse(e.target.result);
          if (!d.customers || !d.products || !d.plans) { alert('Invalid backup file'); return; }
          if (!window.confirm(`Import backup?\n\nThis will replace:\n• ${d.customers.length} customers\n• ${d.products.length} products\n• ${d.plans.length} plans\n\nCurrent data will be overwritten.`)) return;
          // Rows missing from the backup are soft-deleted; a plain replace would be
          // undone by the sync merge, which keeps every cloud row not marked deleted.
          const replace = (cur, inc) => {
            const ids = new Set(inc.map(r => r && r.id));
            return [...inc, ...(cur || []).filter(r => r && r.id && !ids.has(r.id)).map(r => ({ ...r, _deleted: true }))];
          };
          const st = this.state;
          this.setState({
            customers: replace(st.customers, d.customers), products: replace(st.products, d.products), plans: replace(st.plans, d.plans),
            settings: d.settings || st.settings, ledger: replace(st.ledger, d.ledger || []), udpiEntries: replace(st.udpiEntries, d.udpiEntries || []),
            ...(d.invoices ? { invoices: replace(st.invoices, d.invoices) } : {}), ...(d.staff ? { staff: replace(st.staff, d.staff) } : {}),
          });
          alert('✓ Backup imported successfully!');
        } catch(e) { alert('Could not read file — make sure it is a valid Aqsat backup.'); }
      };
      reader.readAsText(file);
    };
    this.requirePin(doImport);
  };

  exportCSV = () => {
    const rows = [['Customer', 'Product', 'Total', 'Down', 'Monthly', 'Paid', 'Remaining', 'Status', 'Start Date']];
    this.activePlans().forEach(pl => {
      const c = this._planCustomer(pl);
      const p = this._planProduct(pl);
      const st = this.planStats(pl);
      rows.push([c.name, p.name, pl.total, pl.down, pl.monthly, st.paidAmount, st.remaining, pl.status, pl.startDate]);
    });
    const csv = rows.map(r => r.join(',')).join('\n');
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
    const a = document.createElement('a'); a.href = url; a.download = 'aqsat-plans.csv'; a.click();
  };

  getReportAccounts() {
    const accs = this.getAccounts();
    const sel = this.state.reportAccounts;
    if (!sel || sel.length === 0) return accs.map(a => a.id);
    return sel;
  }

  toggleReportAccount = (accId) => {
    const accs = this.getAccounts();
    const all = accs.map(a => a.id);
    let sel = this.state.reportAccounts || [...all];
    if (sel.includes(accId)) {
      sel = sel.filter(id => id !== accId);
      if (sel.length === 0) sel = [...all];
    } else {
      sel = [...sel, accId];
    }
    if (sel.length === all.length) sel = null;
    this.setState({ reportAccounts: sel });
  }

  downloadReportPDF = (type) => {
    const accs = this.getAccounts();
    const selIds = this.getReportAccounts();
    const selAccs = accs.filter(a => selIds.includes(a.id));
    const biz = this.state.settings.businessName || 'Aqsat';
    const owner = this.state.settings.ownerName || '';

    let title, dateLabel, rows = [];

    if (type === 'daily') {
      const dateStr = this.state.dayBookDate || this.todayStr();
      const dayLabel = new Date(dateStr + 'T00:00:00').toLocaleDateString('en', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
      title = 'Daily Report / روزنامچہ';
      dateLabel = dayLabel;
      const allSelAccs = selIds.length === accs.length;
      const allTx = this._buildTxList().filter(tx => tx.date === dateStr && (allSelAccs || selIds.includes(tx.accountId)));
      let totalIn = 0, totalOut = 0;
      allTx.forEach(tx => {
        const acc = accs.find(a => a.id === tx.accountId);
        const accName = acc ? acc.name : '';
        if (tx.source === 'plan') {
          totalIn += tx.amount;
          rows.push({ desc: (tx.customer ? tx.customer.name : 'Customer') + ' — Installment', account: accName, inAmt: tx.amount, outAmt: 0 });
        } else if (tx.source === 'ledger') {
          const le = tx.ledgerEntry;
          const isInc = le.type === 'income';
          if (isInc) { totalIn += tx.amount; rows.push({ desc: le.category + (le.note ? ' — ' + le.note : ''), account: accName, inAmt: tx.amount, outAmt: 0 }); }
          else { totalOut += tx.amount; rows.push({ desc: le.category + (le.note ? ' — ' + le.note : ''), account: accName, inAmt: 0, outAmt: tx.amount }); }
        } else if (tx.source === 'udpi') {
          const u = tx.udpiEntry;
          if (u.direction === 'borrowed') { totalIn += tx.amount; rows.push({ desc: u.person + ' (Borrowed)', account: accName, inAmt: tx.amount, outAmt: 0 }); }
          else { totalOut += tx.amount; rows.push({ desc: u.person + ' (Lent)', account: accName, inAmt: 0, outAmt: tx.amount }); }
        }
      });
      rows.push({ desc: 'TOTAL', account: '', inAmt: totalIn, outAmt: totalOut, isTotal: true });
    } else {
      const mKey = this.state.pnlMonth || (new Date().getFullYear() + '-' + String(new Date().getMonth() + 1).padStart(2, '0'));
      const mLabel = new Date(mKey + '-01T00:00:00').toLocaleDateString('en', { month: 'long', year: 'numeric' });
      title = 'Monthly P&L Report / ماہانہ نفع نقصان';
      dateLabel = mLabel;
      let instCollected = 0, instProfit = 0, downPayments = 0, productCost = 0;
      this.activePlans().forEach(pl => {
        const financed = Math.max(0, pl.total - (pl.down || 0));
        const scheduleTotal = pl.schedule.reduce((s, x) => s + x.amount, 0) || 1;
        const profit = Math.max(0, scheduleTotal - financed);
        const profitPerRupee = profit / scheduleTotal;
        const idPart = (pl.id || '').replace(/^pl_/, '');
        const createdMs = parseInt(idPart, 36);
        const createdDate = isFinite(createdMs) && createdMs > 0 ? new Date(createdMs) : (pl.startDate ? new Date(pl.startDate) : null);
        const createdKey = createdDate ? createdDate.getFullYear() + '-' + String(createdDate.getMonth() + 1).padStart(2, '0') : '';
        if (createdKey === mKey && (selIds.length >= accs.length || selIds.includes(pl.accountId))) {
          downPayments += (pl.down || 0);
          productCost += (pl.total || 0);
        }
        pl.schedule.forEach(s => {
          if (s.paid && s.paidDate && s.paidDate.slice(0, 7) === mKey && (selIds.length >= accs.length || selIds.includes(s.accountId || pl.accountId))) {
            instCollected += (s.amountPaid || s.amount);
            instProfit += (s.amountPaid || s.amount) * profitPerRupee;
          }
        });
      });
      const mLedger = this.activeLedger().filter(le => le.date && le.date.slice(0, 7) === mKey && (selIds.length >= accs.length || selIds.includes(le.accountId)) && !le.udpiRef && le.category !== 'Udhar' && le.category !== 'Udhar Return' && !this._isPlanLedgerEntry(le));
      const ledgerIncome = mLedger.filter(le => le.type === 'income').reduce((s, le) => s + le.amount, 0);
      const ledgerExpense = mLedger.filter(le => le.type === 'expense').reduce((s, le) => s + le.amount, 0);
      const totalIncome = instCollected + downPayments + ledgerIncome;
      const totalExpense = ledgerExpense + productCost;
      const netPnL = totalIncome - totalExpense;
      rows = [
        { section: 'Income / آمدنی' },
        { desc: 'Installments Collected / اقساط وصول', amount: instCollected },
        { desc: 'Down Payments / ایڈوانس', amount: downPayments },
        { desc: 'Other Income / دیگر آمدنی', amount: ledgerIncome },
        { desc: 'Total Income / کل آمدنی', amount: totalIncome, isTotal: true },
        { section: 'Expenses / اخراجات' },
        { desc: 'Product Cost / پلانز کی لاگت', amount: productCost },
        { desc: 'Expenses / لیجر اخراجات', amount: ledgerExpense },
        { desc: 'Total Expenses / کل اخراجات', amount: totalExpense, isTotal: true },
        { section: 'Profitability / منافع' },
        { desc: 'Markup Earned / قسط کا منافع', amount: Math.round(instProfit) },
        { desc: 'Net P&L / خالص نفع نقصان', amount: netPnL, isTotal: true, isNet: true },
      ];
    }

    const accLabel = selAccs.length === accs.length ? 'All Accounts' : selAccs.map(a => a.name).join(', ');
    const fmtPKR = (n) => 'Rs ' + (Math.round(n) || 0).toLocaleString('en-PK');
    let html = '<!DOCTYPE html><html><head><meta charset="utf-8"><title>' + title + '</title>';
    html += '<style>body{font-family:Arial,sans-serif;margin:40px;color:#1a2b1f}h1{font-size:20px;margin:0}h2{font-size:13px;color:#7a7663;margin:4px 0 0}.meta{font-size:12px;color:#7a7663;margin:16px 0 20px;border-bottom:2px solid #ece8dc;padding-bottom:12px}';
    html += 'table{width:100%;border-collapse:collapse;margin-top:12px}th{text-align:left;font-size:11px;color:#7a7663;text-transform:uppercase;padding:8px 6px;border-bottom:2px solid #ece8dc}td{padding:8px 6px;font-size:13px;border-bottom:1px solid #f2eee2}';
    html += '.mono{font-family:monospace}.right{text-align:right}.green{color:#0f6b4b}.red{color:#b91c1c}.bold{font-weight:700}.total-row{border-top:2px solid #ece8dc;font-weight:700;font-size:14px}.section{font-weight:700;font-size:14px;padding-top:16px;border:none}.net{font-size:16px}';
    html += '@media print{body{margin:20px}}</style></head><body>';
    html += '<h1>' + biz + '</h1><h2>' + title + '</h2>';
    html += '<div class="meta">' + dateLabel + '<br>Accounts: ' + accLabel + (owner ? '<br>Prepared by: ' + owner : '') + '<br>Generated: ' + new Date().toLocaleString('en-PK') + '</div>';

    if (type === 'daily') {
      html += '<table><thead><tr><th>Description</th><th>Account</th><th class="right">Money In</th><th class="right">Money Out</th></tr></thead><tbody>';
      rows.forEach(r => {
        const cls = r.isTotal ? ' class="total-row"' : '';
        html += '<tr' + cls + '><td>' + r.desc + '</td><td>' + r.account + '</td><td class="mono right green">' + (r.inAmt ? fmtPKR(r.inAmt) : '') + '</td><td class="mono right red">' + (r.outAmt ? fmtPKR(r.outAmt) : '') + '</td></tr>';
      });
      html += '</tbody></table>';
    } else {
      html += '<table><thead><tr><th>Item</th><th class="right">Amount</th></tr></thead><tbody>';
      rows.forEach(r => {
        if (r.section) { html += '<tr><td class="section" colspan="2">' + r.section + '</td></tr>'; return; }
        const cls = r.isTotal ? (r.isNet ? 'total-row net' : 'total-row') : '';
        const color = r.isNet ? (r.amount >= 0 ? 'green' : 'red') : '';
        html += '<tr class="' + cls + '"><td>' + r.desc + '</td><td class="mono right bold ' + color + '">' + (r.isNet && r.amount >= 0 ? '+' : '') + fmtPKR(r.amount) + '</td></tr>';
      });
      html += '</tbody></table>';
    }
    html += '<div class="no-print" style="margin-top:24px;padding-top:16px;border-top:2px solid #ece8dc;display:flex;justify-content:space-between;align-items:center"><button type="button" onclick="goBack()" style="padding:10px 18px;border-radius:8px;background:#111827;color:#fff;font-weight:700;border:none;cursor:pointer">← Back / واپس جائیں</button><button type="button" onclick="window.print()" style="padding:10px 18px;border-radius:8px;background:#0f6b4b;color:#fff;font-weight:700;border:none;cursor:pointer">🖨 Print</button></div>';
    html += '<script>function goBack(){try{if(window.opener&&!window.opener.closed){window.close();return;}}catch(e){}if(window.history.length>1){window.history.back();}else{try{window.close();}catch(e){}window.location.href=window.location.origin||"/";}}window.addEventListener("keydown",function(e){if(e.key==="Escape")goBack();});</script>';
    html += '</body></html>';

    this.openPdfSheet(html, { title });
  }

  toggleDark = () => {
    const dm = !this.state.darkMode;
    this.setState({ darkMode: dm });
    localStorage.setItem('aqsat_dark', dm ? '1' : '0');
  };

  setPin = (pin) => {
    if (pin) localStorage.setItem('aqsat_pin', pin);
    else localStorage.removeItem('aqsat_pin');
    this._pinUnlocked = true;
    this.setState({ savedPin: pin, settings: { ...this.state.settings, pin, pinAt: new Date().toISOString() } });
  };

  submitPin = async () => {
    if (this._staffPinLen()) {
      const pin = this.state.enteredPin;
      try {
        const r = await this.apiFetch('/api/staff/pin', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ pin }) });
        const j = await r.json().catch(() => ({}));
        if (r.ok) { this._pinUnlocked = true; this.setState({ pinLocked: false, enteredPin: '', pinLockError: false }); }
        else this.setState({ enteredPin: '', pinLockError: r.status === 429 || j.left === 0 ? j.error : j.left ? `Wrong PIN · ${j.left} tries left` : true });
      } catch (e) { this.setState({ enteredPin: '', pinLockError: 'No internet — try again' }); }
      return;
    }
    if (this.state.enteredPin === this.state.savedPin) {
      this._pinUnlocked = true;
      this.setState({ pinLocked: false, enteredPin: '', pinLockError: false });
    } else {
      this.setState({ enteredPin: '', pinLockError: true });
    }
  };
  pinLockKey = (k) => {
    if (k === 'del') {
      this.setState(s => ({ enteredPin: s.enteredPin.slice(0, -1), pinLockError: false }));
    } else if (this.state.enteredPin.length < 6) {
      this.setState(s => {
        const next = s.enteredPin + k;
        if (next.length === this._pinLength()) setTimeout(() => this.submitPin(), 150);
        return { enteredPin: next, pinLockError: false };
      });
    }
  };

  openDeletePlan  = (planId) => this.requirePin(() => this.setState({ deletePlanModal: { open: true, planId, pinInput: '' } }));
  closeDeletePlan = () => this.setState({ deletePlanModal: { open: false, planId: null, pinInput: '' } });
  confirmDeletePlan = () => {
    const { planId } = this.state.deletePlanModal;
    this.setState({ plans: this.state.plans.map(p => p.id === planId ? { ...p, _deleted: true } : p), deletePlanModal: { open: false, planId: null, pinInput: '' } });
  };

  updatePlanLateFee = (planId, key, value) => {
    this.setState({ plans: this.state.plans.map(pl =>
      pl.id !== planId ? pl : { ...pl, lateFee: { ...(pl.lateFee || {}), [key]: value } }
    )});
  };

  toggleLateFeePanel = (planId) => {
    if (this.state.lateFeePanel === planId) { this.setState({ lateFeePanel: null }); return; }
    this.requirePin(() => this.setState({ lateFeePanel: planId }));
  };

  toggleReportMonthPanel = (planId) => {
    this.setState({ reportMonthPanel: this.state.reportMonthPanel === planId ? null : planId });
  };

  setPlanReportMonth = (planId, month) => {
    this.setState({ plans: this.state.plans.map(pl => pl.id !== planId ? pl : { ...pl, reportMonth: month || null }) });
  };

  // Handover gate: a financed phone may only be marked handed over once its
  // device-lock record exists and is provisioned, so none leaves un-enrolled.
  markHandover = async (planId) => {
    try {
      const resp = await this.apiFetch('/api/device/for-plan?planId=' + encodeURIComponent(planId));
      const r = await resp.json().catch(() => ({}));
      if (!resp.ok) { alert('Could not verify device lock: ' + (r.error || resp.status)); return; }
      if (!r.enrolled) {
        alert('Phone is not enrolled in Device Lock yet.\nEnroll it on the Devices page first, then mark handover.\n\nفون ابھی ڈیوائس لاک میں رجسٹر نہیں ہوا۔ پہلے Devices صفحہ پر رجسٹر کریں۔');
        return;
      }
      this.setState({ plans: this.state.plans.map(pl => pl.id === planId ? { ...pl, handedOver: true, handoverAt: this.todayStr() } : pl) });
    } catch (e) {
      alert('Could not reach the server to verify the device. Try again when online.');
    }
  };
  undoHandover = (planId) => {
    this.requirePin(() => this.setState({ plans: this.state.plans.map(pl => pl.id === planId ? { ...pl, handedOver: false, handoverAt: null } : pl) }));
  };

  openEditPlan = (planId) => {
    const pl = this.state.plans.find(p => p.id === planId);
    if (!pl) return;
    const financed0 = Math.max(0, (pl.total || 0) - (pl.down || 0));
    const initAmt = String(Math.round(financed0 * (pl.interest || 0) / 100));
    const firstUnpaid = pl.schedule.find(s => !s.paid);
    const initInst = String(firstUnpaid ? firstUnpaid.amount : (pl.installmentAmount || pl.monthly || 0));
    const doOpen = () => this.setState({ editPlanModal: { open: true, planId, pinInput: '', pinConfirmed: true, draftCustomerId: pl.customerId, draftProductId: pl.productId, draftTotal: String(pl.total), draftDown: String(pl.down), draftInterest: String(pl.interest || 0), draftInterestAmount: initAmt, draftInstallmentAmount: initInst, draftStartDate: pl.startDate || '', draftSchedule: pl.schedule.map(s => ({ ...s })), draftImei: pl.imei || '', draftChassisNo: pl.chassisNo || '', draftEngineNo: pl.engineNo || '', draftSerialNo: pl.serialNo || '', draftNotes: pl.notes || '', draftSoldBy: pl.soldBy || '' } });
    this.requirePin(doOpen);
  };
  closeEditPlan = () => this.setState({ editPlanModal: { open: false, planId: null, pinInput: '', pinConfirmed: true, draftCustomerId: '', draftProductId: '', draftTotal: '', draftDown: '', draftInterest: '', draftInterestAmount: '', draftInstallmentAmount: '', draftStartDate: '', draftSchedule: [], draftImei: '', draftChassisNo: '', draftEngineNo: '', draftSerialNo: '', draftNotes: '' } });
  // Rebuilds the unpaid part of a schedule so it sums to total2Pay, keeping paid
  // installments untouched. With a fixed installment amount it produces clean
  // "amt × N + remainder" installments; otherwise it splits equally.
  // Days between installments, never zero or negative. `parseInt(x) || 30` used to
  // allow -1 through, which stepped a schedule backwards a day at a time.
  _freqDays(v) {
    const n = parseInt(v, 10);
    return Number.isFinite(n) && n > 0 ? n : 30;
  }

  _rebuildSchedule(draftSchedule, total2Pay, installAmt, freq, freqDays, startBase, startMoved) {
    // Rows are reused by position further down, so they must be in date order
    // first — otherwise installment n can inherit a date earlier than n-1.
    const byDate = (a, b) => String(a.dueDate || '').localeCompare(String(b.dueDate || ''));
    const paidList = draftSchedule.filter(s => s.paid).sort(byDate);
    const oldUnpaid = draftSchedule.filter(s => !s.paid).sort(byDate);
    const paidSum = paidList.reduce((a, s) => a + this._cashPaid(s), 0);
    const remain = Math.max(0, Math.round(total2Pay - paidSum));
    const stepDate = (idx) => {
      const d = new Date(startBase);
      if (freq === 'days') d.setDate(d.getDate() + idx * freqDays);
      else d.setMonth(d.getMonth() + idx);
      return this._localDateStr(d);
    };
    let unpaidAmounts = [];
    if (installAmt > 0 && remain > 0) {
      let r = remain, guard = 0;
      while (r > 0.5 && guard < 600) { const amt = Math.min(installAmt, Math.round(r)); unpaidAmounts.push(amt); r -= amt; guard++; }
    } else if (oldUnpaid.length > 0 && remain > 0) {
      const per = Math.round(remain / oldUnpaid.length);
      unpaidAmounts = oldUnpaid.map((_, i) => i === oldUnpaid.length - 1 ? Math.round(remain - per * (oldUnpaid.length - 1)) : per);
    }
    const schedule = paidList.map((s, i) => ({ ...s, n: i + 1 }));
    // Regenerate every due date only when the plan's start date has moved. If it
    // has not, the dates on the rows are kept — including any the user just typed
    // into an installment. Those edits used to be silently discarded on save.
    const regenerate = startMoved === undefined
      ? (paidList.length === 0 || (oldUnpaid.length > 0 && oldUnpaid[0].dueDate !== stepDate(paidList.length)))
      : !!startMoved;
    // Extra installments created by a price change continue on from the last date
    // already in the plan, rather than restarting at the plan's start date.
    const lastKnown = oldUnpaid.length ? oldUnpaid[oldUnpaid.length - 1].dueDate
      : (paidList.length ? paidList[paidList.length - 1].dueDate : startBase);
    const stepFrom = (base, k) => {
      const d = new Date(base);
      if (freq === 'days') d.setDate(d.getDate() + k * freqDays);
      else d.setMonth(d.getMonth() + k);
      return this._localDateStr(d);
    };
    unpaidAmounts.forEach((amt, j) => {
      const globalIdx = paidList.length + j;
      const dueDate = regenerate ? stepDate(globalIdx)
        : (j < oldUnpaid.length ? oldUnpaid[j].dueDate : stepFrom(lastKnown, j - oldUnpaid.length + 1));
      schedule.push({ n: globalIdx + 1, dueDate, amount: amt, paid: false, paidDate: null });
    });
    // A schedule must run forwards. If an installment still falls due before the
    // one before it — a start date moved without the rest following, say — rebuild
    // the unpaid tail from the plan's own start so the dates line up again. Paid
    // rows are left alone: they record when money actually changed hands.
    const outOfOrder = schedule.findIndex((s, i) => i > 0 && String(s.dueDate) < String(schedule[i - 1].dueDate));
    if (outOfOrder > 0) {
      for (let k = outOfOrder; k < schedule.length; k++) {
        if (!schedule[k].paid) schedule[k] = { ...schedule[k], dueDate: stepDate(k) };
      }
    }
    return schedule;
  }
  // Editing a plan's price or down payment used to leave its Product Cost and
  // Down Payment rows on the old figures, so the recorded cash movement no longer
  // matched the sale. Rows the user has deleted stay deleted — many were removed
  // on purpose back when plan costs still appeared in the Expenses tab.
  _syncPlanLedger(ledger, pl) {
    const belongs = l => l.planRef ? l.planRef === pl.id
      : (!!pl.voucherNo && (l.note || '').includes(pl.voucherNo));
    let changed = false;
    const out = ledger.map(l => {
      if (l._deleted || !this._isPlanLedgerEntry(l) || !belongs(l)) return l;
      if (l.category === 'Product Cost') {
        if (l.amount === pl.total && l.planRef) return l;
        changed = true;
        return { ...l, amount: pl.total, planRef: pl.id };
      }
      // Down payment removed during the edit: the money never came in.
      if (!(pl.down > 0)) { changed = true; return { ...l, _deleted: true }; }
      if (l.amount === pl.down && l.planRef) return l;
      changed = true;
      return { ...l, amount: pl.down, planRef: pl.id };
    });
    // A down payment added during an edit has no row yet. Only create one when the
    // plan has never had one, so a deliberate deletion is not undone.
    const everHadDown = ledger.some(l => l.category === 'Down Payment' && belongs(l));
    if (pl.down > 0 && !everHadDown) {
      const prod = (this.state.products || []).find(x => x.id === pl.productId);
      const cust = (this.state.customers || []).find(c => c.id === pl.customerId);
      out.unshift({
        id: 'le_' + Date.now().toString(36), type: 'income', amount: pl.down,
        accountId: pl.accountId, category: 'Down Payment',
        note: (prod ? prod.name : '') + ' — ' + (cust ? cust.name : '') + ' (' + (pl.voucherNo || '') + ')',
        date: this.todayStr(), planRef: pl.id,
      });
      changed = true;
    }
    return changed ? out : ledger;
  }

  _doSaveEditPlan = () => {
    const em = this.state.editPlanModal;
    const plans = this.state.plans.map(pl => {
      if (pl.id !== em.planId) return pl;
      const total = parseFloat(em.draftTotal) || pl.total;
      const down = parseFloat(em.draftDown) || 0;
      const financed = Math.max(0, total - down);
      // Direct profit amount is the source of truth; interest % is derived at full precision.
      const directAmt = parseFloat(em.draftInterestAmount);
      const hasDirect = em.draftInterestAmount !== '' && em.draftInterestAmount != null && !isNaN(directAmt);
      const profit = Math.max(0, hasDirect ? directAmt : financed * Math.min(parseFloat(em.draftInterest) || 0, 100) / 100);
      const interest = financed > 0 ? (profit / financed) * 100 : 0;
      const total2Pay = financed + profit;
      const installAmt = parseFloat(em.draftInstallmentAmount) || 0;
      const freq = pl.frequency || 'monthly';
      const freqDays = this._freqDays(pl.frequencyDays);
      const startBase = em.draftStartDate || pl.startDate || this.todayStr();
      // A plan saved with a bad gap (frequencyDays of 0 or less) has dates that are
      // wrong by definition — they stepped backwards or stood still. Regenerate them
      // rather than carrying the bad dates forward.
      const badFreq = freq === 'days' && !(parseInt(pl.frequencyDays, 10) > 0);
      const startMoved = !!em.draftStartDate && em.draftStartDate !== pl.startDate;
      const schedule = this._rebuildSchedule(em.draftSchedule, total2Pay, installAmt, freq, freqDays, startBase, startMoved || badFreq);
      const allPaid = schedule.length > 0 && schedule.every(s => s.paid);
      const months = schedule.length;
      const firstUnpaid = schedule.find(s => !s.paid);
      const monthly = installAmt > 0 ? installAmt : (firstUnpaid ? firstUnpaid.amount : (months > 0 ? Math.round(total2Pay / months) : 0));
      return { ...pl, customerId: em.draftCustomerId || pl.customerId, productId: em.draftProductId || pl.productId, total, down, interest, monthly, installmentAmount: installAmt, startDate: em.draftStartDate || pl.startDate, months, schedule, frequencyDays: freqDays, imei: em.draftImei, chassisNo: em.draftChassisNo, engineNo: em.draftEngineNo, serialNo: em.draftSerialNo, notes: em.draftNotes, soldBy: em.draftSoldBy !== undefined ? em.draftSoldBy : (pl.soldBy || ''), status: allPaid ? 'completed' : 'active' };
    });
    const edited = plans.find(pl => pl.id === em.planId);
    const ledger = edited ? this._syncPlanLedger(this.state.ledger || [], edited) : this.state.ledger;
    this.setState({ plans, ledger, editPlanModal: { open: false, planId: null, pinInput: '', pinConfirmed: true, draftCustomerId: '', draftProductId: '', draftTotal: '', draftDown: '', draftInterest: '', draftInterestAmount: '', draftStartDate: '', draftSchedule: [], draftImei: '', draftChassisNo: '', draftEngineNo: '', draftSerialNo: '', draftNotes: '' } });
  };
  submitEditPlanPin = () => {
    const { pinInput } = this.state.editPlanModal;
    if (pinInput === this.state.savedPin) {
      this._doSaveEditPlan();
    } else {
      this.setState({ editPlanModal: { ...this.state.editPlanModal, pinInput: '' } });
      alert('غلط PIN — Wrong PIN');
    }
  };
  confirmEditPlan = () => {
    if (this.state.savedPin) {
      this.setState({ editPlanModal: { ...this.state.editPlanModal, pinConfirmed: false, pinInput: '' } });
    } else {
      this._doSaveEditPlan();
    }
  };

  openAddProduct  = () => this.setState({ addProductOpen: true, newProduct: { name: '', nameUr: '', category: 'Mobile', price: '', costPrice: '', stock: '', emoji: '📱' } });
  closeAddProduct = () => this.setState({ addProductOpen: false });
  saveNewProduct  = () => {
    const np = this.state.newProduct;
    if (!np.name || !np.price) { alert('Please enter product name and price'); return; }
    const p = { id: 'p_' + Date.now().toString(36), name: np.name, nameUr: np.nameUr || np.name, category: np.category, price: parseFloat(np.price) || 0, costPrice: parseFloat(np.costPrice) || 0, stock: parseInt(np.stock) || 0, emoji: np.emoji || '📦' };
    this.setState({ products: [p, ...this.state.products], addProductOpen: false });
  };
  openEditProduct = (id) => {
    const p = this.state.products.find(x => x.id === id);
    if (!p) return;
    this.requirePin(() => this.setState({ editProductModal: { open: true, id, name: p.name, nameUr: p.nameUr || '', category: p.category, price: String(p.price), costPrice: String(p.costPrice || ''), stock: String(p.stock || 0), emoji: p.emoji || '📦' } }));
  };
  closeEditProduct = () => this.setState({ editProductModal: { open: false, id: null, name: '', nameUr: '', category: 'Mobile', price: '', costPrice: '', stock: '', emoji: '📦' } });
  saveEditProduct = () => {
    const ep = this.state.editProductModal;
    if (!ep.name || !ep.price) { alert('Please enter product name and price'); return; }
    this.updateProduct(ep.id, { name: ep.name, nameUr: ep.nameUr || ep.name, category: ep.category, price: parseFloat(ep.price) || 0, costPrice: parseFloat(ep.costPrice) || 0, stock: parseInt(ep.stock) || 0, emoji: ep.emoji || '📦' });
    this.closeEditProduct();
  };
  deleteProduct = (id) => {
    this.requirePin(() => {
      const p = this.state.products.find(x => x.id === id);
      const plans = this.activePlans().filter(pl => pl.productId === id);
      const msg = plans.length > 0
        ? 'WARNING: ' + (p ? p.name : 'Product') + ' is used in ' + plans.length + ' plan(s)!\nDelete product AND all plans?\n\nخبردار: ' + plans.length + ' پلان میں استعمال ہو رہی ہے!'
        : 'Delete ' + (p ? p.name : 'this product') + '?\nکیا آپ ' + (p ? p.name : 'یہ پروڈکٹ') + ' ڈیلیٹ کرنا چاہتے ہیں؟';
      if (!confirm(msg)) return;
      const products = this.state.products.map(x => x.id === id ? { ...x, _deleted: true } : x);
      const updatedPlans = plans.length > 0 ? (this.state.plans || []).map(pl => pl.productId === id ? { ...pl, _deleted: true } : pl) : this.state.plans;
      this.setState({ products, plans: updatedPlans });
      this.closeEditProduct();
    });
  };

  // ─── helpers ───
  h = React.createElement;

  card(children, extra = {}) {
    const { onClick, className, key, ...restStyle } = extra;
    return this.h('div', {
      key,
      className,
      onClick,
      style: { background: '#ffffff', border: '1px solid #ece8dc', borderRadius: 14, padding: 16, ...(onClick ? { cursor: 'pointer' } : {}), ...restStyle }
    }, children);
  }

  sectionHeader(title, ur, action) {
    return this.h('div', { style: { display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 10, paddingBottom: 10, marginBottom: 4, borderBottom: '1px solid #f2eee2', flexWrap: 'wrap' } },
      this.h('div', { style: { display: 'flex', alignItems: 'baseline', gap: 8 } },
        this.h('div', { style: { fontSize: 15, fontWeight: 800, letterSpacing: '-0.01em' } }, title),
        ur ? this.h('div', { className: 'ur', style: { fontSize: 12, color: '#7a7663' } }, ur) : null,
      ),
      action,
    );
  }

  // ─── screens ───
  renderDashboard() {
    const h = this.h;
    const { customers, products } = this.state;
    const plans = this.activePlans();
    const today = this.today();
    let cashToday = 0, upcomingWeek = 0, overdueTotal = 0, overdueCount = 0;
    let dueTodayList = [], upcomingList = [], overdueList = [], recentPayments = [];
    const totalOutstanding = plans.reduce((a, pl) => a + this.planStats(pl).remaining, 0);

    plans.forEach(pl => {
      const c = customers.find(x => x.id === pl.customerId);
      const p = products.find(x => x.id === pl.productId);
      pl.schedule.forEach(s => {
        const diff = this.dayDiff(s.dueDate);
        if (!s.paid && diff === 0) { cashToday += s.amount; dueTodayList.push({ pl, s, c, p, diff }); }
        if (!s.paid && diff > 0 && diff <= 7) { upcomingWeek += s.amount; upcomingList.push({ pl, s, c, p, diff }); }
        if (!s.paid && diff < 0) { overdueTotal += s.amount; overdueCount++; overdueList.push({ pl, s, c, p, diff }); }
        if (s.paid && s.paidDate) {
          const pDiff = -this.dayDiff(s.paidDate);
          if (pDiff >= 0 && pDiff <= 14) recentPayments.push({ pl, s, c, p, pDiff });
        }
      });
    });
    overdueList.sort((a, b) => a.diff - b.diff);
    upcomingList.sort((a, b) => a.diff - b.diff);
    recentPayments.sort((a, b) => a.pDiff - b.pDiff);

    const receivedTodayList = recentPayments.filter(r => r.pDiff === 0);
    const totalReceivedToday = receivedTodayList.reduce((s, r) => s + this._cashPaid(r.s), 0);

    const kpiCard = (label, ur, value, sub, tone, onClick, extra) => {
      const ac = { green: '#0f6b4b', amber: '#a26a10', red: '#a4362b', neutral: '#1a2b1f' }[tone];
      const hero = extra && extra.hero;
      return h('button', {
        type: 'button',
        onClick,
        className: 'tap',
        style: {
          textAlign: 'left', width: '100%',
          background: '#ffffff',
          border: '1px solid ' + (hero ? '#b9dcc8' : '#ece8dc'),
          color: '#1a2b1f',
          borderRadius: 16, padding: '16px 18px',
          display: 'flex', flexDirection: 'column', gap: 6, minWidth: 0,
        }
      },
        h('div', { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 6, width: '100%' } },
          h('span', { style: { fontSize: 12.5, fontWeight: 700, color: '#3a4a3f' } }, label),
          h('span', { className: 'ur', style: { fontSize: 12, color: '#7a7663', lineHeight: 1.4 } }, ur),
        ),
        h('div', { className: 'mono kpi-val', style: { fontSize: 26, fontWeight: 700, letterSpacing: '-0.03em', color: ac, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' } }, value),
        h('div', { style: { fontSize: 12, color: '#7a7663', minHeight: 16 } }, sub || ''),
        hero
          ? h('div', { style: { height: 6, borderRadius: 6, background: '#eaf5ee', overflow: 'hidden', marginTop: 4 } }, h('div', { style: { height: '100%', width: Math.round((extra.pct || 0) * 100) + '%', background: '#0f6b4b', borderRadius: 6 } }))
          : h('span', { style: { fontSize: 12, fontWeight: 700, color: ac === '#1a2b1f' ? '#0f6b4b' : ac, marginTop: 4, display: 'inline-flex', alignItems: 'center', gap: 4 } }, 'View', icon('chevronRight', 14)),
      );
    };

    // ── KPI Detail Modal renderer ─────────────────────────────────────────────
    const kpiModal = this.state.dashKpiModal;
    const closeKpiModal = () => this.setState({ dashKpiModal: null });
    const dashKpiTab = this.state.dashKpiTab || (dueTodayList.length > 0 ? 'due' : 'received');

    const kpiModalEl = kpiModal ? (() => {
      const isToday = kpiModal === 'today';
      const showReceived = isToday && dashKpiTab === 'received';

      const configs = {
        today: {
          title: showReceived ? 'Received Today' : 'Due Today',
          titleUr: showReceived ? 'آج وصول شدہ رقم' : 'آج کی واجب الادا اقساط',
          color: '#0f6b4b',
          bg: '#f0fdf4',
          totalAmt: showReceived ? totalReceivedToday : cashToday,
          list: showReceived ? receivedTodayList : dueTodayList,
          empty: showReceived ? 'No payments received today' : 'No installments due today',
          emptyUr: showReceived ? 'آج کوئی رقم وصول نہیں ہوئی' : 'آج کوئی قسط واجب نہیں',
          renderItem: (r, i) => {
            const c = r.c; const p = r.p;
            if (showReceived) {
              return h('div', {
                key: i,
                onClick: () => { closeKpiModal(); this.openPlan(r.pl); },
                style: { display: 'flex', alignItems: 'center', gap: 10, padding: '11px 0', borderTop: i === 0 ? 'none' : '1px solid #e6f4ed', cursor: 'pointer' }
              },
                h('div', { style: { width: 38, height: 38, borderRadius: 10, background: (c && c.color) || '#d3e9dd', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, fontSize: 13, flexShrink: 0 } }, (c && c.avatar) || '?'),
                h('div', { style: { flex: 1, minWidth: 0 } },
                  h('div', { style: { fontWeight: 700, fontSize: 13, color: '#16211c' } }, c ? c.name : '—'),
                  h('div', { style: { fontSize: 11, color: '#5a6a5f' } }, (p ? p.name : '') + ' · Installment #' + (r.s.n || r.s.month)),
                  h('div', { style: { fontSize: 10, color: '#0f6b4b', fontWeight: 700, marginTop: 2 } }, '✓ Paid Today / آج وصول ہوا'),
                ),
                h('div', { style: { textAlign: 'right', flexShrink: 0 } },
                  h('div', { className: 'mono', style: { fontWeight: 800, fontSize: 14, color: '#0f6b4b' } }, '+ ' + this.fmtPKR(this._cashPaid(r.s))),
                  h('div', { style: { fontSize: 10, color: '#7a7663', marginTop: 1 } }, 'Received'),
                ),
              );
            }
            return h('div', {
              key: i,
              onClick: () => { closeKpiModal(); this.openPlan(r.pl); },
              style: { display: 'flex', alignItems: 'center', gap: 10, padding: '11px 0', borderTop: i === 0 ? 'none' : '1px solid #e6f4ed', cursor: 'pointer' }
            },
              h('div', { style: { width: 38, height: 38, borderRadius: 10, background: (c && c.color) || '#d3e9dd', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, fontSize: 13, flexShrink: 0 } }, (c && c.avatar) || '?'),
              h('div', { style: { flex: 1, minWidth: 0 } },
                h('div', { style: { fontWeight: 700, fontSize: 13, color: '#16211c' } }, c ? c.name : '—'),
                h('div', { style: { fontSize: 11, color: '#5a6a5f' } }, (p ? p.name : '') + ' · Installment #' + (r.s.n || r.s.month)),
                h('div', { style: { fontSize: 10, color: '#0f6b4b', fontWeight: 600, marginTop: 2 } }, 'Due Today / آج واجب الادا'),
              ),
              h('div', { style: { textAlign: 'right', flexShrink: 0 } },
                h('div', { className: 'mono', style: { fontWeight: 800, fontSize: 14, color: '#0f6b4b' } }, this.fmtPKR(r.s.amount)),
                h('div', { style: { display: 'flex', gap: 5, marginTop: 4, justifyContent: 'flex-end', alignItems: 'center' } },
                  c && c.phone ? h('a', {
                    href: this.waPlanLink(c, p, r.pl, r.s),
                    target: '_blank',
                    rel: 'noopener',
                    onClick: (e) => e.stopPropagation(),
                    title: 'Send reminder via WhatsApp',
                    style: { padding: '4px 8px', borderRadius: 6, background: '#dcfce7', color: '#15803d', fontWeight: 700, fontSize: 12, textDecoration: 'none', display: 'inline-flex', alignItems: 'center' }
                  }, '💬') : null,
                  h('button', {
                    onClick: (e) => { e.stopPropagation(); closeKpiModal(); this.openPayment(r.pl.id, r.s.n); },
                    style: { padding: '4px 10px', borderRadius: 6, background: '#0f6b4b', color: '#fff', fontWeight: 700, fontSize: 10, border: 'none', cursor: 'pointer' }
                  }, 'Collect'),
                ),
              ),
            );
          },
        },
        upcoming: {
          title: 'Upcoming (7 Days)',
          titleUr: 'اگلے ۷ دن کی اقساط',
          color: '#a26a10',
          bg: '#fdf8ec',
          totalAmt: upcomingWeek,
          list: upcomingList,
          empty: 'No upcoming installments in 7 days',
          emptyUr: 'اگلے 7 دنوں میں کوئی قسط نہیں',
          renderItem: (r, i) => {
            const c = r.c; const p = r.p;
            const dLabel = r.diff === 1 ? 'Tomorrow' : 'In ' + r.diff + ' days';
            return h('div', {
              key: i,
              onClick: () => { closeKpiModal(); this.openPlan(r.pl); },
              style: { display: 'flex', alignItems: 'center', gap: 10, padding: '11px 0', borderTop: i === 0 ? 'none' : '1px solid #f0e6c8', cursor: 'pointer' }
            },
              h('div', { style: { width: 38, height: 38, borderRadius: 10, background: (c && c.color) || '#f6e2af', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, fontSize: 13, flexShrink: 0 } }, (c && c.avatar) || '?'),
              h('div', { style: { flex: 1, minWidth: 0 } },
                h('div', { style: { fontWeight: 700, fontSize: 13, color: '#16211c' } }, c ? c.name : '—'),
                h('div', { style: { fontSize: 11, color: '#5a6a5f' } }, (p ? p.name : '') + ' · Installment #' + (r.s.n || r.s.month)),
                h('div', { style: { fontSize: 10, color: '#a26a10', fontWeight: 600, marginTop: 2 } }, '📅 ' + dLabel + ' (' + (r.s.dueDate || '') + ')'),
              ),
              h('div', { style: { textAlign: 'right', flexShrink: 0 } },
                h('div', { className: 'mono', style: { fontWeight: 800, fontSize: 14, color: '#a26a10' } }, this.fmtPKR(r.s.amount)),
                h('div', { style: { display: 'flex', gap: 5, marginTop: 4, justifyContent: 'flex-end', alignItems: 'center' } },
                  c && c.phone ? h('a', {
                    href: this.waPlanLink(c, p, r.pl, r.s),
                    target: '_blank',
                    rel: 'noopener',
                    onClick: (e) => e.stopPropagation(),
                    title: 'Send reminder via WhatsApp',
                    style: { padding: '4px 8px', borderRadius: 6, background: '#dcfce7', color: '#15803d', fontWeight: 700, fontSize: 12, textDecoration: 'none', display: 'inline-flex', alignItems: 'center' }
                  }, '💬') : null,
                  h('div', { style: { fontSize: 10, color: '#7a7663' } }, 'Upcoming'),
                ),
              ),
            );
          },
        },
        overdue: {
          title: 'Overdue Installments',
          titleUr: 'واجب الادا اقساط کی تاریخ',
          color: '#a4362b',
          bg: '#fdf2f0',
          totalAmt: overdueTotal,
          list: overdueList,
          empty: 'No overdue installments',
          emptyUr: 'کوئی واجب المعیاد قسط نہیں',
          renderItem: (r, i) => {
            const c = r.c; const p = r.p;
            const lateFee = this.computeLateFee(r.s, r.pl);
            return h('div', {
              key: i,
              onClick: () => { closeKpiModal(); this.openPlan(r.pl); },
              style: { display: 'flex', alignItems: 'center', gap: 10, padding: '11px 0', borderTop: i === 0 ? 'none' : '1px solid #f5cac2', cursor: 'pointer' }
            },
              h('div', { style: { width: 38, height: 38, borderRadius: 10, background: (c && c.color) || '#f5cac2', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, fontSize: 13, flexShrink: 0 } }, (c && c.avatar) || '?'),
              h('div', { style: { flex: 1, minWidth: 0 } },
                h('div', { style: { fontWeight: 700, fontSize: 13, color: '#16211c' } }, c ? c.name : '—'),
                h('div', { style: { fontSize: 11, color: '#5a6a5f' } }, (p ? p.name : '') + ' · Installment #' + (r.s.n || r.s.month)),
                h('div', { style: { display: 'flex', gap: 6, alignItems: 'center', marginTop: 3, flexWrap: 'wrap' } },
                  h('span', { style: { fontSize: 10, color: '#a4362b', fontWeight: 700, background: '#fee2e2', padding: '1px 6px', borderRadius: 4 } }, Math.abs(r.diff) + ' days late'),
                  lateFee > 0 ? h('span', { style: { fontSize: 10, color: '#7c3aed', fontWeight: 700, background: '#f3e8ff', padding: '1px 6px', borderRadius: 4 } }, '+' + this.fmtPKR(lateFee) + ' late fee') : null,
                  h('span', { style: { fontSize: 10, color: '#7a7663' } }, 'Due: ' + (r.s.dueDate || '')),
                ),
              ),
              h('div', { style: { textAlign: 'right', flexShrink: 0 } },
                h('div', { className: 'mono', style: { fontWeight: 800, fontSize: 14, color: '#a4362b' } }, this.fmtPKR(r.s.amount)),
                h('div', { style: { display: 'flex', gap: 5, marginTop: 4, justifyContent: 'flex-end', alignItems: 'center' } },
                  c && c.phone ? h('a', {
                    href: this.waPlanLink(c, p, r.pl, r.s),
                    target: '_blank',
                    rel: 'noopener',
                    onClick: (e) => e.stopPropagation(),
                    title: 'Send reminder via WhatsApp',
                    style: { padding: '4px 8px', borderRadius: 6, background: '#dcfce7', color: '#15803d', fontWeight: 700, fontSize: 12, textDecoration: 'none', display: 'inline-flex', alignItems: 'center' }
                  }, '💬') : null,
                  h('button', {
                    onClick: (e) => { e.stopPropagation(); closeKpiModal(); this.openPayment(r.pl.id, r.s.n); },
                    style: { padding: '4px 10px', borderRadius: 6, background: '#a4362b', color: '#fff', fontWeight: 700, fontSize: 10, border: 'none', cursor: 'pointer' }
                  }, 'Collect'),
                ),
              ),
            );
          },
        },
        outstanding: {
          title: 'Outstanding Plans',
          titleUr: 'باقی اقساط پلانز',
          color: '#3a4a3f',
          bg: '#f8faf7',
          totalAmt: totalOutstanding,
          list: plans.filter(pl => this.planStats(pl).remaining > 0).sort((a, b) => this.planStats(b).remaining - this.planStats(a).remaining).map(pl => ({ pl, c: customers.find(x => x.id === pl.customerId), p: products.find(x => x.id === pl.productId), stats: this.planStats(pl) })),
          empty: 'No outstanding plans',
          emptyUr: 'کوئی بقایا پلان نہیں',
          renderItem: (r, i) => {
            const c = r.c; const p = r.p; const st = r.stats;
            const pct = st.total > 0 ? Math.round(st.paidAmount / st.total * 100) : 0;
            return h('div', {
              key: i,
              onClick: () => { closeKpiModal(); this.openPlan(r.pl); },
              style: { display: 'flex', alignItems: 'center', gap: 10, padding: '11px 0', borderTop: i === 0 ? 'none' : '1px solid #e6eae5', cursor: 'pointer' }
            },
              h('div', { style: { width: 38, height: 38, borderRadius: 10, background: (c && c.color) || '#e6eae5', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, fontSize: 13, flexShrink: 0 } }, (c && c.avatar) || '?'),
              h('div', { style: { flex: 1, minWidth: 0 } },
                h('div', { style: { fontWeight: 700, fontSize: 13, color: '#16211c' } }, c ? c.name : '—'),
                h('div', { style: { fontSize: 11, color: '#5a6a5f' } }, p ? p.name : ''),
                h('div', { style: { height: 5, borderRadius: 3, background: '#e6eae5', marginTop: 4, overflow: 'hidden' } },
                  h('div', { style: { height: '100%', borderRadius: 3, background: '#0f6b4b', width: pct + '%' } }),
                ),
                h('div', { style: { fontSize: 10, color: '#7a7663', marginTop: 3, display: 'flex', gap: 6, alignItems: 'center' } },
                  h('span', {}, pct + '% paid (' + this.fmtPKR(st.paidAmount) + ')'),
                  st.overdue.length > 0 ? h('span', { style: { color: '#a4362b', fontWeight: 700 } }, '· ' + st.overdue.length + ' overdue') : h('span', { style: { color: '#0f6b4b' } }, '· on track'),
                ),
              ),
              h('div', { style: { textAlign: 'right', flexShrink: 0 } },
                h('div', { className: 'mono', style: { fontWeight: 800, fontSize: 14, color: '#3a4a3f' } }, this.fmtPKR(st.remaining)),
                h('div', { style: { fontSize: 10, color: '#7a7663', marginTop: 1 } }, 'remaining'),
              ),
            );
          },
        },
      };

      const cfg = configs[kpiModal];
      if (!cfg) return null;

      return h('div', {
        onClick: closeKpiModal,
        style: { position: 'fixed', inset: 0, background: 'rgba(20,32,27,.45)', zIndex: 9990, display: 'flex', alignItems: 'flex-end', animation: 'fadeIn .15s ease-out' }
      },
        h('div', {
          onClick: e => e.stopPropagation(),
          style: { width: '100%', maxWidth: 560, margin: '0 auto', background: '#fff', borderRadius: '20px 20px 0 0', padding: '0 0 32px', maxHeight: '82vh', display: 'flex', flexDirection: 'column', boxShadow: '0 -8px 40px rgba(0,0,0,.18)', overflow: 'hidden' }
        },
          // Handle
          h('div', { style: { display: 'flex', justifyContent: 'center', padding: '10px 0 2px' } },
            h('div', { style: { width: 40, height: 4, borderRadius: 2, background: '#d8ded9' } }),
          ),
          // Header
          h('div', { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 18px 12px', borderBottom: '1px solid #e6eae5' } },
            h('div', {},
              h('div', { style: { fontWeight: 800, fontSize: 16, color: cfg.color } }, cfg.title),
              h('div', { className: 'ur', style: { fontSize: 12, color: '#7a7663', marginTop: 1 } }, cfg.titleUr),
            ),
            h('div', { style: { display: 'flex', alignItems: 'center', gap: 8 } },
              h('span', { style: { fontSize: 12, fontWeight: 700, background: cfg.bg, color: cfg.color, padding: '4px 10px', borderRadius: 10 } }, cfg.list.length + ' entries'),
              h('button', { onClick: closeKpiModal, style: { background: 'none', border: 'none', fontSize: 20, color: '#7a7663', cursor: 'pointer', padding: '0 4px', lineHeight: 1 } }, '✕'),
            ),
          ),

          // Sub-tabs for Cash Today (Due vs Received)
          isToday ? h('div', { style: { display: 'flex', gap: 6, padding: '8px 18px', borderBottom: '1px solid #e6eae5', background: '#faf9f5' } },
            h('button', {
              onClick: () => this.setState({ dashKpiTab: 'due' }),
              style: {
                flex: 1,
                padding: '7px 10px',
                borderRadius: 8,
                fontSize: 11,
                fontWeight: 700,
                background: !showReceived ? '#0f6b4b' : '#f4f1e6',
                color: !showReceived ? '#fff' : '#3a4a3f',
                border: 'none',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 6,
                transition: 'all .15s'
              }
            }, 'Due Today (' + dueTodayList.length + ')', h('span', { className: 'mono', style: { opacity: 0.85 } }, this.fmtPKR(cashToday))),
            h('button', {
              onClick: () => this.setState({ dashKpiTab: 'received' }),
              style: {
                flex: 1,
                padding: '7px 10px',
                borderRadius: 8,
                fontSize: 11,
                fontWeight: 700,
                background: showReceived ? '#0f6b4b' : '#f4f1e6',
                color: showReceived ? '#fff' : '#3a4a3f',
                border: 'none',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 6,
                transition: 'all .15s'
              }
            }, 'Received (' + receivedTodayList.length + ')', h('span', { className: 'mono', style: { opacity: 0.85 } }, this.fmtPKR(totalReceivedToday))),
          ) : null,

          // Total Summary Banner
          h('div', { style: { padding: '8px 18px', background: cfg.bg, display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid #ece8dc' } },
            h('span', { style: { fontSize: 11, fontWeight: 700, color: cfg.color, textTransform: 'uppercase', letterSpacing: '0.04em' } }, 'Total Amount / کل رقم'),
            h('span', { className: 'mono', style: { fontSize: 15, fontWeight: 800, color: cfg.color } }, this.fmtPKR(cfg.totalAmt)),
          ),

          // Scrollable list
          h('div', { style: { overflowY: 'auto', padding: '0 18px', flex: 1 } },
            cfg.list.length === 0
              ? h('div', { style: { textAlign: 'center', padding: '40px 20px', color: '#7a7663' } },
                  h('div', { style: { fontSize: 36, marginBottom: 8 } }, '✅'),
                  h('div', { style: { fontWeight: 700, fontSize: 14, color: '#1a2b1f' } }, cfg.empty),
                  h('div', { className: 'ur', style: { fontSize: 12, marginTop: 4, color: '#8b978f' } }, cfg.emptyUr),
                )
              : cfg.list.map((r, i) => cfg.renderItem(r, i))
          ),
        ),
      );
    })() : null;

    const todayBase = totalReceivedToday + cashToday;
    const totalLateFees = plans.reduce((a, p) => a + this.planStats(p).lateFees, 0);

    const avatar = (c, tone) => h('div', { style: { width: 40, height: 40, borderRadius: 12, background: (c && c.color) || (tone === 'red' ? '#fdecea' : '#eaf5ee'), display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, fontSize: 13, color: '#3a2f1a', flexShrink: 0 } }, (c && c.avatar) || '?');
    const waBtn = (href) => h('a', { href, target: '_blank', rel: 'noopener', 'aria-label': 'Send WhatsApp reminder', title: 'Send reminder via WhatsApp', onClick: e => e.stopPropagation(), style: { width: 36, height: 36, borderRadius: 10, background: '#dcfce7', color: '#15803d', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 } }, icon('whatsapp', 17));
    const linkBtn = (label, onClick, color) => h('button', { onClick, style: { color: color || '#0f6b4b', fontWeight: 700, fontSize: 12.5, display: 'inline-flex', alignItems: 'center', gap: 3, padding: '6px 4px' } }, label, icon('chevronRight', 14));
    const panel = (title, ur, action, body, extra) => h('section', { style: { background: '#ffffff', border: '1px solid #ece8dc', borderRadius: 16, overflow: 'hidden', minWidth: 0, ...(extra || {}) } },
      h('div', { style: { display: 'flex', alignItems: 'center', gap: 8, padding: '12px 18px', borderBottom: '1px solid #f2eee2' } },
        h('h2', { style: { margin: 0, fontSize: 15.5, fontWeight: 800, letterSpacing: '-0.01em' } }, title),
        ur ? h('span', { className: 'ur', style: { fontSize: 12, color: '#7a7663' } }, ur) : null,
        h('div', { style: { marginLeft: 'auto' } }, action || null),
      ),
      body,
    );
    const empty = (text) => h('div', { style: { padding: '22px 18px', color: '#7a7663', fontSize: 13, display: 'flex', alignItems: 'center', gap: 8 } }, icon('check', 16, { style: { color: '#0f6b4b' } }), text);
    const nameCol = (title, sub, subColor) => h('div', { style: { flex: 1, minWidth: 0 } },
      h('div', { style: { fontWeight: 700, fontSize: 14, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' } }, title),
      h('div', { style: { fontSize: 12, color: subColor || '#7a7663', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', fontWeight: subColor ? 600 : 400 } }, sub),
    );
    const scroll = (rows, max) => h('div', { style: { maxHeight: max || 'none', overflowY: max ? 'auto' : 'visible' } }, rows);

    return h('div', { className: 'screen', style: { display: 'flex', flexDirection: 'column', gap: 16 } },
      kpiModalEl,
      h('div', { style: { display: 'flex', alignItems: 'flex-end', gap: 12, flexWrap: 'wrap' } },
        h('div', { style: { flex: 1, minWidth: 220 } },
          h('div', { style: { fontSize: 13, color: '#7a7663', fontWeight: 600 } }, 'Assalam-o-Alaikum' + (this.state.settings.ownerName ? ', ' + this.state.settings.ownerName.split(' ')[0] : '')),
          h('div', { style: { fontSize: 24, fontWeight: 800, letterSpacing: '-0.02em', marginTop: 2 } }, new Date().toLocaleDateString('en-PK', { weekday: 'long', day: 'numeric', month: 'long' })),
        ),
        h('div', { style: { display: 'flex', gap: 8, flexWrap: 'wrap' } },
          this.canUse('customers') && h('button', { className: 'btn', onClick: () => this.openAddCustomer(), style: { height: 42, padding: '0 14px', borderRadius: 11, background: '#ffffff', border: '1px solid #ece8dc', fontWeight: 700, fontSize: 13, display: 'inline-flex', alignItems: 'center', gap: 7 } }, icon('userPlus', 16), 'Add customer'),
          this.canUse('plans') && h('button', { className: 'btn', onClick: () => this.go('plans'), style: { height: 42, padding: '0 14px', borderRadius: 11, background: '#ffffff', border: '1px solid #ece8dc', fontWeight: 700, fontSize: 13, display: 'inline-flex', alignItems: 'center', gap: 7 } }, icon('cash', 16), 'Collect payment'),
        ),
      ),
      h('div', { className: 'kpi-grid kpi-new', style: { display: 'grid', gap: 12 } },
        kpiCard('Cash Today', 'آج کی وصولی', this.fmtPKR(cashToday), dueTodayList.length + ' due · ' + this.fmtPKR(totalReceivedToday) + ' received', 'green', () => this.setState({ dashKpiModal: 'today', dashKpiTab: dueTodayList.length > 0 ? 'due' : 'received' }), { hero: true, pct: todayBase > 0 ? totalReceivedToday / todayBase : 0 }),
        kpiCard('Upcoming (7d)', 'اگلے ۷ دن', this.fmtPKR(upcomingWeek), upcomingList.length + ' installments', 'amber', () => this.setState({ dashKpiModal: 'upcoming' })),
        kpiCard('Overdue', 'بقایا', this.fmtPKR(overdueTotal), overdueCount + ' late · +' + this.fmtPKR(totalLateFees) + ' fees', 'red', () => this.setState({ dashKpiModal: 'overdue' })),
        kpiCard('Outstanding', 'باقی رقم', this.fmtPKR(totalOutstanding), plans.filter(p => p.status === 'active').length + ' active plans', 'neutral', () => this.setState({ dashKpiModal: 'outstanding' })),
      ),
      (() => {
        const udpiList = this.activeUdpiEntries();
        if (udpiList.length === 0) return null;
        const todayS = this.todayStr();

        const parseMs = (id, dateStr, timeStr) => this._udharActionMs(id, dateStr, timeStr);

        const people = {};
        udpiList.forEach(u => {
          const name = (u.person || '').trim();
          if (!name) return;
          const key = name.toLowerCase();
          if (!people[key]) people[key] = { name, lent: 0, borrowed: 0, entries: [], actions: [] };
          const p = people[key];
          p.entries.push(u);
          if (u.direction === 'lent' && !u.returned) {
            p.lent += u.amount - (u.returnedAmount || 0);
          } else if (u.direction === 'borrowed' && !u.returned) {
            p.borrowed += u.amount - (u.returnedAmount || 0);
          }
          p.actions.push({
            type: u.direction === 'lent' ? 'gave' : 'got',
            amount: u.amount,
            date: u.date,
            note: u.note || '',
            ms: parseMs(u.id, u.date, u.time),
            entryId: u.id,
          });
          (u.partialReturns || []).forEach(pr => {
            p.actions.push({
              type: 'got',
              amount: pr.amount,
              date: pr.date,
              note: 'Partial payment',
              ms: parseMs(pr.id, pr.date, pr.time),
              entryId: u.id,
            });
          });
        });

        const duesList = Object.values(people)
          .map(p => {
            const balance = p.lent - p.borrowed;
            p.actions.sort((a, b) => b.ms - a.ms);
            const latestAction = p.actions[0] || null;
            return {
              name: p.name,
              balance,
              entries: p.entries,
              latestAction,
              latestMs: latestAction ? latestAction.ms : 0,
            };
          })
          .filter(p => p.balance > 0)
          .sort((a, b) => b.latestMs - a.latestMs);

        if (duesList.length === 0) return null;
        const sorted = duesList.slice(0, 10);

        const avatarColors = ['#b91c1c','#0f6b4b','#3b82f6','#a26a10','#7c3aed','#0891b2','#c2410c','#4338ca'];
        const getAvatarColor = (name) => avatarColors[Math.abs((name || '').split('').reduce((a, c) => a + c.charCodeAt(0), 0)) % avatarColors.length];
        const initials = (name) => (name || '').split(' ').map(w => w[0]).slice(0, 2).join('').toUpperCase();

        if (!this.canUse('udharbook')) return null;
        return h('div', null,
          this.card([
            this.sectionHeader('Recent Dues', 'اُدھار واجبات', this.canUse('udharbook') && h('button', { onClick: () => this.go('udharbook'), style: { color: '#0f6b4b', fontWeight: 600, fontSize: 12 } }, 'Full Book →')),
            h('div', { style: { display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(260px,1fr))', gap: '2px 12px' } },
              ...sorted.map((p, i) => {
                const act = p.latestAction;
                let actLabel = '';
                let isGot = false;
                if (act) {
                  isGot = act.type === 'got';
                  const days = act.date ? Math.round((new Date(todayS) - new Date(act.date)) / 86400000) : null;
                  const dLabel = days === 0 ? 'today' : days === 1 ? 'yesterday' : (days !== null && days > 0 ? days + 'd ago' : (act.date || ''));
                  const actionVerb = isGot ? 'Got' : 'Gave';
                  const noteSnippet = act.note ? ' (' + (act.note.length > 18 ? act.note.slice(0, 16) + '…' : act.note) + ')' : '';
                  actLabel = `${actionVerb} ${this.fmtPKR(act.amount)}${noteSnippet} · ${dLabel}`;
                }
                const ac = getAvatarColor(p.name);
                const firstLent = p.entries.find(u => u.direction === 'lent' && !u.returned);

                return h('div', {
                  key: p.name,
                  onClick: () => this.setState({ route: 'udharbook', udharPerson: p.name }),
                  style: { display: 'flex', alignItems: 'center', gap: 8, padding: '7px 0', borderTop: '1px solid #f2eee2', cursor: 'pointer' }
                },
                  h('div', { style: { width: 30, height: 30, borderRadius: 8, background: ac + '18', color: ac, display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, fontSize: 11, flexShrink: 0 } }, initials(p.name)),
                  h('div', { style: { flex: 1, minWidth: 0 } },
                    h('div', { style: { fontWeight: 600, fontSize: 12, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' } }, p.name),
                    h('div', { style: { fontSize: 10, color: isGot ? '#0f6b4b' : '#7a7663', fontWeight: isGot ? 600 : 400, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', display: 'flex', alignItems: 'center', gap: 3 } },
                      h('span', { style: { width: 6, height: 6, borderRadius: '50%', background: isGot ? '#0f6b4b' : '#b91c1c', display: 'inline-block', flexShrink: 0 } }),
                      actLabel
                    ),
                  ),
                  h('div', { style: { textAlign: 'right', flexShrink: 0 } },
                    h('div', { className: 'mono', style: { fontWeight: 700, fontSize: 12, color: '#b91c1c' } }, this.fmtPKR(p.balance)),
                    h('button', {
                      onClick: e => {
                        e.stopPropagation();
                        if (firstLent) {
                          this.markUdpiReturned(firstLent.id);
                        } else {
                          this.openUdpiModal();
                          setTimeout(() => this.setState({ udpiModal: { ...this.state.udpiModal, open: true, direction: 'borrowed', person: p.name, amount: '', note: '', date: this.todayStr() } }), 20);
                        }
                      },
                      style: { marginTop: 2, background: '#0f6b4b', color: 'white', padding: '2px 7px', borderRadius: 5, fontSize: 10, fontWeight: 700, border: 'none', cursor: 'pointer' }
                    }, '💰 Got'),
                  ),
                );
              }),
            ),
          ]),
        );
      })(),
      h('div', { className: 'dash-pair' },
        panel('Due today', 'آج کی اقساط', linkBtn('View all', () => this.setState({ dashKpiModal: 'today', dashKpiTab: 'due' })),
          dueTodayList.length === 0 ? empty('No collections due today.')
            : scroll(dueTodayList.map((row, i) => h('div', { key: i, className: 'list-row' },
              avatar(row.c),
              nameCol(row.c ? row.c.name : '—', (row.p ? row.p.name : '') + ' · #' + row.s.n + ' of ' + row.pl.months),
              h('span', { className: 'hide-sm', style: { fontSize: 11.5, fontWeight: 700, padding: '4px 10px', borderRadius: 20, background: '#fdf2d9', color: '#7a5100', flexShrink: 0 } }, 'Due today'),
              h('div', { className: 'mono', style: { fontWeight: 700, fontSize: 14, flexShrink: 0, minWidth: 74, textAlign: 'right' } }, this.fmtPKR(row.s.amount)),
              row.c && row.c.phone ? waBtn(this.waPlanLink(row.c, row.p, row.pl, row.s)) : null,
              h('button', { onClick: () => this.openPayment(row.pl.id, row.s.n), style: { height: 36, padding: '0 14px', borderRadius: 10, background: '#0f6b4b', color: '#ffffff', fontWeight: 700, fontSize: 13, flexShrink: 0 } }, 'Collect'),
            )), 460),
        ),
        panel('Overdue', 'بقایا اقساط', this.canUse('reminders') && linkBtn('Remind', () => this.go('reminders'), '#a4362b'),
          overdueList.length === 0 ? empty('All caught up.')
            : scroll(overdueList.map((row, i) => h('div', { key: i, className: 'list-row' },
              avatar(row.c, 'red'),
              nameCol(row.c ? row.c.name : '—', Math.abs(row.diff) + ' days late · ' + (row.p ? row.p.name : ''), '#a4362b'),
              h('div', { className: 'mono', style: { fontWeight: 700, fontSize: 13.5, color: '#a4362b', flexShrink: 0 } }, this.fmtPKR(row.s.amount)),
              row.c && row.c.phone ? waBtn(this.waPlanLink(row.c, row.p, row.pl, row.s)) : null,
              h('button', { 'aria-label': 'Collect from ' + (row.c ? row.c.name : ''), title: 'Collect', onClick: () => this.openPayment(row.pl.id, row.s.n), style: { width: 36, height: 36, borderRadius: 10, background: '#fdecea', color: '#a4362b', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 } }, icon('cash', 17)),
            )), 360),
        ),
      ),
      this.canUse('devices') && h('div', null, this.renderLockCompare()),
      h('div', { className: 'dash-pair' },
        panel('Upcoming this week', 'اس ہفتے', upcomingList.length ? linkBtn('All', () => this.setState({ dashKpiModal: 'upcoming' })) : null,
          upcomingList.length === 0 ? empty('Nothing due in the next 7 days.')
            : scroll(upcomingList.map((row, i) => h('div', { key: i, className: 'list-row' },
              h('div', { style: { width: 40, height: 40, borderRadius: 12, background: '#fdf2d9', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', flexShrink: 0 } },
                h('div', { style: { fontSize: 14, fontWeight: 800, color: '#a26a10', lineHeight: 1 } }, new Date(row.s.dueDate).getDate()),
                h('div', { style: { fontSize: 9, color: '#a26a10', textTransform: 'uppercase', fontWeight: 700 } }, new Date(row.s.dueDate).toLocaleDateString('en', { month: 'short' })),
              ),
              nameCol(row.c ? row.c.name : '—', (row.diff === 1 ? 'Tomorrow' : 'In ' + row.diff + ' days') + ' · ' + (row.p ? row.p.name : '')),
              h('div', { className: 'mono', style: { fontWeight: 700, fontSize: 13.5, flexShrink: 0 } }, this.fmtPKR(row.s.amount)),
              row.c && row.c.phone ? waBtn(this.waPlanLink(row.c, row.p, row.pl, row.s)) : null,
            )), 380),
        ),
        panel('Recent payments', 'حالیہ ادائیگیاں', recentPayments.length ? h('span', { style: { fontSize: 12, color: '#7a7663', fontWeight: 600 } }, 'Last 14 days') : null,
          recentPayments.length === 0 ? empty('No payments in the last 14 days.')
            : scroll(recentPayments.map((row, i) => h('div', { key: i, className: 'list-row' },
              h('div', { style: { width: 32, height: 32, borderRadius: '50%', background: '#eaf5ee', color: '#0f6b4b', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 } }, icon('check', 16, { stroke: 2.5 })),
              nameCol(row.c ? row.c.name : '—', (row.pDiff === 0 ? 'Today' : row.pDiff === 1 ? 'Yesterday' : row.pDiff + ' days ago') + ' · ' + (row.p ? row.p.name : '')),
              h('div', { className: 'mono', style: { fontWeight: 700, fontSize: 13.5, color: '#0f6b4b', flexShrink: 0 } }, '+' + this.fmtPKR(this._cashPaid(row.s))),
            )), 380),
        ),
      ),
      (() => {
        const le = this.activeLedger().filter(x => !x.udpiRef && x.category !== 'Udhar' && x.category !== 'Udhar Return' && !this._isPlanLedgerEntry(x));
        const curMonth = this.todayStr().slice(0, 7);
        const mEntries = le.filter(x => x.date.startsWith(curMonth));
        const mInc = mEntries.filter(x => x.type === 'income').reduce((s, x) => s + x.amount, 0);
        const mExp = mEntries.filter(x => x.type === 'expense').reduce((s, x) => s + x.amount, 0);
        const mNet = mInc - mExp;
        if (le.length === 0 || !this.canUse('ledger')) return null;
        return h('div', { className: 'tap', style: { display: 'flex', alignItems: 'center', gap: 12, padding: '14px 18px', background: '#ffffff', border: '1px solid #ece8dc', borderRadius: 16, flexWrap: 'wrap', cursor: 'pointer' }, onClick: () => this.go('ledger') },
          h('div', { style: { fontSize: 14, fontWeight: 800, display: 'inline-flex', alignItems: 'center', gap: 8 } }, icon('ledger', 17, { style: { color: '#0f6b4b' } }), 'This month in the ledger'),
          h('div', { style: { display: 'flex', gap: 14, marginLeft: 'auto' } },
            h('span', { className: 'mono', style: { fontSize: 13, fontWeight: 700, color: '#0f6b4b' } }, '↑ ' + this.fmtPKR(mInc)),
            h('span', { className: 'mono', style: { fontSize: 13, fontWeight: 700, color: '#b91c1c' } }, '↓ ' + this.fmtPKR(mExp)),
            h('span', { className: 'mono', style: { fontSize: 13, fontWeight: 800, color: mNet >= 0 ? '#0f6b4b' : '#b91c1c' } }, 'Net ' + (mNet >= 0 ? '+' : '-') + this.fmtPKR(Math.abs(mNet))),
          ),
          h('span', { style: { fontSize: 11, color: '#7a7663' } }, 'View →'),
        );
      })(),
    );
  }

  renderCustomers() {
    const h = this.h;
    const q = this.state.searchQuery.toLowerCase();
    const customers = this.activeCustomers();
    const rows = customers
      .filter(c => !q || (c.name || '').toLowerCase().includes(q) || (c.nameUr || '').includes(q) || (c.phone || '').includes(q) || (c.area || '').toLowerCase().includes(q))
      .map(c => ({ c, st: this.customerStats(c.id) }))
      .sort((a, b) => (b.c.id || '').localeCompare(a.c.id || ''));
    return h('div', { className: 'screen' },
      h('div', { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20, flexWrap: 'wrap', gap: 12 } },
        h('div', {}, h('div', { style: { fontSize: 14, color: '#7a7663' } }, customers.length + ' customers')),
        h('div', { style: { display: 'flex', gap: 8 } },
          h('button', { onClick: () => this.go('newplan'), style: { background: '#f4f1e6', color: '#3a4a3f', padding: '10px 16px', borderRadius: 10, fontWeight: 600, fontSize: 13 } }, '＋ New Plan'),
          h('button', { onClick: this.openAddCustomer, style: { background: '#0f6b4b', color: 'white', padding: '10px 16px', borderRadius: 10, fontWeight: 600, fontSize: 13 } }, '＋ Add Customer'),
        ),
      ),
      h('div', null,
        h('div', { style: { display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(280px,1fr))', gap: 12 } },
          rows.map(({ c, st }) =>
            h('button', { key: c.id, className: 'tap', onClick: () => this.go('customer', { id: c.id }), style: { textAlign: 'left', background: '#ffffff', border: '1px solid #ece8dc', borderRadius: 12, padding: 16, display: 'flex', flexDirection: 'column', gap: 10, cursor: 'pointer' } },
              h('div', { style: { display: 'flex', gap: 12, alignItems: 'center' } },
                h('div', { style: { width: 44, height: 44, borderRadius: 12, background: c.color, display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, color: '#3a2f1a' } }, c.avatar),
                h('div', { style: { flex: 1, minWidth: 0 } },
                  h('div', { style: { fontWeight: 700, fontSize: 15 } }, c.name),
                  h('div', { className: 'ur', style: { fontSize: 12, color: '#7a7663', marginTop: -2 } }, c.nameUr),
                ),
                st.overdue > 0 ? h('div', { style: { background: '#fdecea', color: '#a4362b', fontSize: 10, fontWeight: 700, padding: '3px 8px', borderRadius: 20 } }, 'OVERDUE') : null,
              ),
              h('div', { style: { display: 'flex', gap: 14, flexWrap: 'wrap', fontSize: 12, color: '#7a7663' } },
                c.phone ? h('span', null, '📞 ' + c.phone) : null,
                (c.area || c.city) ? h('span', null, '📍 ' + (c.area || c.city)) : null),
              h('div', { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: 10, borderTop: '1px solid #ece8dc' } },
                h('div', {},
                  h('div', { style: { fontSize: 10, color: '#7a7663', textTransform: 'uppercase', letterSpacing: '0.05em', fontWeight: 600 } }, 'Outstanding'),
                  h('div', { className: 'mono', style: { fontWeight: 700, fontSize: 15, color: st.overdue > 0 ? '#a4362b' : '#1a2b1f' } }, this.fmtPKR(st.remaining)),
                ),
                h('div', { style: { fontSize: 11, color: '#7a7663' } }, st.plans.length + ' plan' + (st.plans.length === 1 ? '' : 's')),
              ),
            )),
        ),
      ),
    );
  }

  renderCustomerDetail() {
    const h = this.h;
    const id = this.state.routeParams.id;
    const c = this.state.customers.find(x => x.id === id);
    if (!c) return h('div', {}, 'Customer not found.');
    const st = this.customerStats(id);
    const nextPair = st.plans.flatMap(pl => pl.schedule.filter(s => !s.paid).map(s => ({ pl, s }))).sort((a, b) => new Date(a.s.dueDate) - new Date(b.s.dueDate))[0];
    const nextInst = nextPair && nextPair.s;
    const moreOpen = this.state.custMoreOpen === c.id;
    const closeMore = () => this.setState({ custMoreOpen: null });
    const btn = { padding: '10px 14px', borderRadius: 10, fontSize: 13, fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: 6, textDecoration: 'none', whiteSpace: 'nowrap' };
    const ghost = { ...btn, background: '#ffffff', border: '1px solid #ece8dc', color: '#3a4a3f' };
    const menuItem = (label, onClick, danger) => h('button', { onClick: () => { closeMore(); onClick(); }, className: 'nav-item', style: { display: 'block', width: '100%', textAlign: 'left', padding: '9px 12px', borderRadius: 8, fontSize: 13, fontWeight: 600, color: danger ? '#a4362b' : '#3a4a3f' } }, label);
    return h('div', { className: 'screen' },
      h('button', { onClick: () => this.go('customers'), style: { fontSize: 13, color: '#7a7663', marginBottom: 16, fontWeight: 500 } }, '← Back to customers'),
      this.card([
        h('div', { style: { display: 'flex', gap: 20, alignItems: 'center', flexWrap: 'wrap' } },
          h('div', { style: { width: 72, height: 72, borderRadius: 20, background: c.color, display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, fontSize: 26, color: '#3a2f1a' } }, c.avatar),
          h('div', { style: { flex: 1, minWidth: 200 } },
            h('div', { style: { fontSize: 24, fontWeight: 800, letterSpacing: '-0.01em' } }, c.name),
            h('div', { className: 'ur', style: { fontSize: 16, color: '#7a7663' } }, c.nameUr),
            h('div', { style: { display: 'flex', gap: 16, marginTop: 8, flexWrap: 'wrap', fontSize: 13, color: '#5a6a5f' } },
              c.phone ? h('span', {}, '📞 ' + c.phone) : null,
              c.cnic ? h('span', {}, '🆔 ' + c.cnic) : null,
              (c.area || c.city) ? h('span', {}, '📍 ' + (c.area || c.city)) : null,
              h('span', {}, '📅 Joined ' + this.fmtDate(c.joined)),
            ),
          ),
          h('div', { style: { display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' } },
            nextPair ? h('button', { className: 'btn', onClick: () => this.openPayment(nextPair.pl.id, nextPair.s.n), style: { ...btn, background: '#0f6b4b', color: '#ffffff' } }, '💵 Collect ' + this.fmtPKR(nextInst.amount)) : null,
            nextInst && c.phone ? h('button', { className: 'btn', onClick: () => { const pr = this.state.products.find(x => x.id === nextPair.pl.productId); this.sendInstallmentReminder(c, nextPair.pl, pr, nextInst); }, style: ghost }, '🤖 Send reminder') : null,
            h('button', { className: 'btn', onClick: () => this.setState({ newPlan: { ...this.state.newPlan, customerId: c.id } }, () => this.go('newplan')), style: nextPair ? ghost : { ...btn, background: '#0f6b4b', color: '#ffffff' } }, '＋ New plan'),
            h('div', { style: { position: 'relative' } },
              h('button', { className: 'btn', onClick: () => this.setState({ custMoreOpen: moreOpen ? null : c.id }), style: ghost }, '⋯ More'),
              moreOpen ? h('div', { onClick: closeMore, style: { position: 'fixed', inset: 0, zIndex: 40 } }) : null,
              moreOpen ? h('div', { style: { position: 'absolute', right: 0, top: '100%', marginTop: 6, zIndex: 41, background: '#ffffff', border: '1px solid #ece8dc', borderRadius: 12, padding: 6, minWidth: 210, boxShadow: '0 8px 24px rgba(26,43,31,.12)' } },
                menuItem('✎ Edit customer', () => this.openEditCustomer(c.id)),
                nextInst && c.phone ? menuItem('💬 WhatsApp (type it myself)', () => window.open(this.waLink(c.phone, c.name, nextInst.amount, nextInst.dueDate), '_blank', 'noopener')) : null,
                c.phone ? menuItem('📞 Call', () => { window.location.href = 'tel:' + c.phone; }) : null,
                c.phone ? h('div', { style: { height: 1, background: '#f2eee2', margin: '4px 6px' } }) : null,
                c.phone ? menuItem('🔗 Send portal link', () => this.sharePortalLink(c)) : null,
                c.phone ? menuItem('📋 Copy portal link', () => this.copyPortalLink(c.phone)) : null,
                c.phone ? menuItem('👁 Preview portal', () => window.open(this.getPortalLink(c.phone), '_blank', 'noopener')) : null,
                h('div', { style: { height: 1, background: '#f2eee2', margin: '4px 6px' } }),
                menuItem('🗑 Delete customer', () => this.deleteCustomer(c.id), true),
              ) : null,
            ),
          ),
        ),
        h('div', { style: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(140px,1fr))', gap: 12, marginTop: 24 } },
          [['Total sold', this.fmtPKR(st.total), '#1a2b1f'], ['Received', this.fmtPKR(st.paid), '#0f6b4b'], ['Outstanding', this.fmtPKR(st.remaining), st.overdue > 0 ? '#a4362b' : '#1a2b1f'], ['Overdue', this.fmtPKR(st.overdue), '#a4362b']].map(([lbl, val, col], i) =>
            h('div', { key: i, style: { background: '#fdfcf8', border: '1px solid #ece8dc', borderRadius: 12, padding: 14 } },
              h('div', { style: { fontSize: 11, color: '#7a7663', textTransform: 'uppercase', letterSpacing: '0.05em', fontWeight: 600 } }, lbl),
              h('div', { className: 'mono', style: { fontSize: 18, fontWeight: 700, color: col, marginTop: 4 } }, val),
            )),
        ),
      ]),
      h('div', { style: { marginTop: 24 } },
        this.sectionHeader('Installment Plans', 'اقساط پلانز'),
        st.plans.length === 0
          ? this.card(h('div', { style: { padding: 20, color: '#7a7663', textAlign: 'center' } }, 'No plans yet.'))
          : h('div', { style: { display: 'flex', flexDirection: 'column', gap: 14 } }, st.plans.map(pl => this.renderPlanCard(pl))),
      ),
    );
  }

  // Open a plan where it lives: the customer's page, or the Plans list
  // (expanded) when the customer is gone.
  openPlan(pl) {
    if (!pl) return;
    if (this.state.customers.some(c => c.id === pl.customerId) && this.canRoute('customer')) { this.go('customer', { id: pl.customerId }); return; }
    this.setState({ planOpen: { ...(this.state.planOpen || {}), [pl.id]: true }, planFilter: 'all', planPeriod: 'all', planCategory: '', planLimit: Math.max(this.state.planLimit || 30, this.state.plans.length) }, () => this.go('plans'));
  }

  // A plan can outlive its customer or product (deleted, or not synced yet).
  _planCustomer(pl) { return this.state.customers.find(x => x.id === pl.customerId) || { id: pl.customerId, name: 'Unknown customer', nameUr: 'نامعلوم گاہک', phone: '', missing: true }; }
  _planProduct(pl) { return this.state.products.find(x => x.id === pl.productId) || { id: pl.productId, name: 'Deleted product', nameUr: 'حذف شدہ پروڈکٹ', category: '', emoji: '📦', price: pl.total || 0, missing: true }; }

  renderPlanCard(pl) {
    const h = this.h;
    const p = this._planProduct(pl);
    const c = this._planCustomer(pl);
    const st = this.planStats(pl);
    const isOverdue = st.overdue.length > 0;
    return h('div', { key: pl.id, style: { background: '#ffffff', border: '1px solid #ece8dc', borderRadius: 16, padding: 20 } },
      h('div', { style: { display: 'flex', gap: 16, alignItems: 'flex-start', flexWrap: 'wrap' } },
        h('div', { style: { width: 52, height: 52, borderRadius: 14, background: '#f4f1e6', color: '#3a4a3f', display: 'flex', alignItems: 'center', justifyContent: 'center' } }, icon(p && this.isPhoneCat(p.category) ? 'phone' : p && this.isVehicleCat(p.category) ? 'bike' : 'box', 24)),
        h('div', { style: { flex: 1, minWidth: 180 } },
          h('div', { style: { display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' } },
            h('div', { style: { fontSize: 16, fontWeight: 700 } }, p.name),
            pl.status === 'completed'
              ? h('span', { style: { fontSize: 10, fontWeight: 700, color: '#0f6b4b', background: '#eaf5ee', padding: '3px 8px', borderRadius: 20 } }, '✓ COMPLETED')
              : isOverdue
                ? h('span', { style: { fontSize: 10, fontWeight: 700, color: '#a4362b', background: '#fdecea', padding: '3px 8px', borderRadius: 20 } }, 'OVERDUE')
                : h('span', { style: { fontSize: 10, fontWeight: 700, color: '#a26a10', background: '#fdf2d9', padding: '3px 8px', borderRadius: 20 } }, 'ACTIVE'),
          ),
          h('div', { style: { fontSize: 12, color: '#7a7663', marginTop: 2 } }, [c ? c.name : '', pl.soldBy ? 'Sold by ' + pl.soldBy : '', 'Started ' + this.fmtDate(pl.startDate), pl.months + ' months' + (pl.interest != null && pl.interest !== '' ? ' @ ' + pl.interest + '% markup' : '')].filter(Boolean).join(' · ')),
          pl.voucherNo ? h('div', { className: 'mono', style: { fontSize: 11, color: '#7a7663', marginTop: 3, fontWeight: 600 } }, pl.voucherNo) : null,
        ),
        h('div', { style: { textAlign: 'right' } },
          h('div', { style: { fontSize: 11, color: '#7a7663', textTransform: 'uppercase', letterSpacing: '0.05em', fontWeight: 600 } }, 'Remaining'),
          h('div', { className: 'mono', style: { fontSize: 20, fontWeight: 700, color: isOverdue ? '#a4362b' : '#1a2b1f' } }, this.fmtPKR(st.remaining)),
          st.lateFees > 0 ? h('div', { style: { marginTop: 4, fontSize: 11, color: '#a4362b', fontWeight: 600 } }, '+ ', h('span', { className: 'mono' }, this.fmtPKR(st.lateFees)), ' late fees') : null,
        ),
      ),
      pl.status !== 'completed' ? h('div', { style: { marginTop: 14, padding: '10px 12px', borderRadius: 10, background: pl.handedOver ? '#eaf5ee' : '#fef3c7', border: '1px solid ' + (pl.handedOver ? '#bbf7d0' : '#f0e0b0'), display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' } },
        h('div', { style: { flex: 1, minWidth: 160, fontSize: 12, fontWeight: 600, color: pl.handedOver ? '#0f6b4b' : '#7a5a10' } },
          pl.handedOver ? ('🔒 Phone handed over' + (pl.handoverAt ? ' · ' + this.fmtDate(pl.handoverAt) : '')) : '⚠ Not handed over — enroll Device Lock first'),
        pl.handedOver
          ? h('button', { onClick: () => this.undoHandover(pl.id), style: { background: '#fff', color: '#7a7663', padding: '6px 10px', borderRadius: 8, fontSize: 12, fontWeight: 600, border: '1px solid #ece8dc', cursor: 'pointer' } }, 'Undo')
          : h('button', { onClick: () => this.markHandover(pl.id), style: { background: '#0f6b4b', color: '#fff', padding: '6px 12px', borderRadius: 8, fontSize: 12, fontWeight: 700, border: 'none', cursor: 'pointer' } }, '✓ Mark handed over'),
      ) : null,
      h('div', { style: { marginTop: 16 } },
        h('div', { style: { display: 'flex', justifyContent: 'space-between', fontSize: 12, marginBottom: 6, color: '#5a6a5f' } },
          h('span', {}, this.fmtPKR(st.paidAmount) + ' paid of ' + this.fmtPKR(st.total)),
          h('span', { style: { fontWeight: 700, color: '#0f6b4b' } }, Math.round(st.progress * 100) + '%'),
        ),
        h('div', { style: { height: 8, background: '#f2eee2', borderRadius: 4, overflow: 'hidden' } },
          h('div', { style: { height: '100%', width: (st.progress * 100) + '%', background: '#0f6b4b', borderRadius: 4, transition: 'width .4s' } }),
        ),
      ),
      h('div', { style: { marginTop: 16, display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(76px,1fr))', gap: 6 } },
        pl.schedule.map(s => {
          const isOverdueS = !s.paid && this.dayDiff(s.dueDate) < 0;
          const isNext = st.next && st.next.n === s.n;
          const bg = s.paid ? '#eaf5ee' : isOverdueS ? '#fdecea' : isNext ? '#fdf2d9' : '#fdfcf8';
          const col = s.paid ? '#0f6b4b' : isOverdueS ? '#a4362b' : isNext ? '#a26a10' : '#7a7663';
          return h('div', { key: s.n, style: { position: 'relative' } },
            h('button', { onClick: () => s.paid ? this.setState({ installmentMenu: this.state.installmentMenu === pl.id + '_' + s.n ? null : pl.id + '_' + s.n }) : this.openPayment(pl.id, s.n), style: { width: '100%', background: bg, border: '1px solid ' + (isNext ? '#f0c977' : '#ece8dc'), borderRadius: 10, padding: '8px 6px', textAlign: 'center', cursor: 'pointer' } },
              h('div', { style: { fontSize: 10, fontWeight: 700, color: col, textTransform: 'uppercase' } }, s.paid ? '✓ Paid' : isOverdueS ? 'Late' : '#' + s.n),
              h('div', { className: 'mono', style: { fontSize: 11, fontWeight: 700, color: '#1a2b1f', marginTop: 2 } }, s.paid ? this.fmtPKR(s.amountPaid || s.amount).replace('Rs ', '') : s.amount >= 1000 ? parseFloat((s.amount / 1000).toFixed(1)) + 'k' : s.amount),
              h('div', { style: { fontSize: 9, color: col, marginTop: 1 } }, s.paid ? new Date(s.paidDate).toLocaleDateString('en', { day: '2-digit', month: 'short' }) : new Date(s.dueDate).toLocaleDateString('en', { day: '2-digit', month: 'short' })),
            ),
            this.state.installmentMenu === pl.id + '_' + s.n ? h('div', { style: { position: 'absolute', top: '100%', left: '50%', transform: 'translateX(-50%)', zIndex: 10, background: '#fff', border: '1px solid #ece8dc', borderRadius: 10, boxShadow: '0 4px 16px rgba(0,0,0,.12)', padding: 6, display: 'flex', flexDirection: 'column', gap: 4, minWidth: 120, marginTop: 4 } },
              h('button', { onClick: () => { this.setState({ installmentMenu: null }); this.editPayment(pl.id, s.n); }, style: { padding: '8px 10px', borderRadius: 8, background: '#eaf5ee', color: '#0f6b4b', fontSize: 12, fontWeight: 600, textAlign: 'left' } }, '✎ Edit Payment'),
              h('button', { onClick: () => { this.setState({ installmentMenu: null }); this.undoPayment(pl.id, s.n); }, style: { padding: '8px 10px', borderRadius: 8, background: '#fdecea', color: '#a4362b', fontSize: 12, fontWeight: 600, textAlign: 'left' } }, '↩ Undo Payment'),
            ) : null,
          );
        }),
      ),
      h('div', { style: { marginTop: 14, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 } },
        pl.status !== 'completed' && st.next
          ? h('div', { style: { fontSize: 13, color: '#5a6a5f' } }, 'Next: ' + this.fmtDate(st.next.dueDate) + ' · ', h('span', { className: 'mono', style: { fontWeight: 700 } }, this.fmtPKR(st.next.amount)))
          : h('div', {}),
        h('div', { style: { display: 'flex', gap: 8, flexWrap: 'wrap' } },
          h('button', { onClick: () => this.openEditPlan(pl.id), 'aria-label': 'Edit plan', title: 'Edit plan', style: { background: '#eaf5ee', color: '#0f6b4b', width: 38, height: 38, borderRadius: 10, display: 'inline-flex', alignItems: 'center', justifyContent: 'center' } }, icon('edit', 17)),
          h('button', { onClick: () => this.openPlanSlip(pl.id), title: 'Installment slip (PDF)', 'aria-label': 'Installment slip', style: { background: '#f4f1e6', color: '#1a2b1f', height: 38, padding: '0 12px', borderRadius: 10, fontSize: 12.5, fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: 6 } }, '🧾 Slip'),
          h('a', { href: '/agreement?plan=' + encodeURIComponent(pl.id), title: pl.agreement && pl.agreement.signedAt ? 'Agreement signed' : 'Installment agreement', 'aria-label': 'Installment agreement', style: { background: pl.agreement && pl.agreement.signedAt ? '#eaf5ee' : '#f4f1e6', color: '#0f6b4b', width: 38, height: 38, borderRadius: 10, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', textDecoration: 'none' } }, icon(pl.agreement && pl.agreement.signedAt ? 'fileCheck' : 'file', 17)),
          h('button', { onClick: () => this.openDeletePlan(pl.id), 'aria-label': 'Delete plan', title: 'Delete plan', style: { background: '#fdecea', color: '#a4362b', width: 38, height: 38, borderRadius: 10, display: 'inline-flex', alignItems: 'center', justifyContent: 'center' } }, icon('trash', 17)),
          h('button', { onClick: () => this.toggleLateFeePanel(pl.id), title: 'Late fee settings', 'aria-label': 'Late fee settings', style: { background: this.state.lateFeePanel === pl.id ? '#fef3c7' : '#f4f1e6', color: '#a26a10', width: 38, height: 38, borderRadius: 10, display: 'inline-flex', alignItems: 'center', justifyContent: 'center' } }, icon('sliders', 17)),
          h('button', { onClick: () => this.toggleReportMonthPanel(pl.id), title: 'Report month', 'aria-label': 'Report month', style: { background: this.state.reportMonthPanel === pl.id || pl.reportMonth ? '#eaf0ff' : '#f4f1e6', color: '#3b5bdb', width: 38, height: 38, borderRadius: 10, display: 'inline-flex', alignItems: 'center', justifyContent: 'center' } }, icon('reports', 17)),
          pl.status !== 'completed' && st.next && c.phone
            ? h('a', { href: this.waPlanLink(c, p, pl, st.next), target: '_blank', rel: 'noopener', 'aria-label': 'WhatsApp reminder', title: 'Send reminder via WhatsApp', style: { background: '#dcfce7', color: '#15803d', width: 38, height: 38, borderRadius: 10, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', textDecoration: 'none' } }, icon('whatsapp', 17))
            : null,
          pl.status !== 'completed' && st.next
            ? h('button', { onClick: () => this.openPayment(pl.id, st.next.n), style: { background: '#0f6b4b', color: 'white', height: 38, padding: '0 16px', borderRadius: 10, fontSize: 13, fontWeight: 700 } }, 'Record Payment')
            : null,
        ),
      ),
      this.state.lateFeePanel === pl.id ? (() => {
        const lf = pl.lateFee || this.state.settings;
        const inp = { type: 'number', style: { width: '100%', border: '1px solid #f0e0b0', borderRadius: 8, padding: '7px 10px', fontSize: 13, background: '#fffdf5', outline: 'none', boxSizing: 'border-box' } };
        const fld = (label, ur, key, val) => h('div', {},
          h('div', { style: { fontSize: 10, fontWeight: 700, color: '#7a5a10', textTransform: 'uppercase', letterSpacing: '0.04em', marginBottom: 4 } }, label, ' ', h('span', { className: 'ur', style: { fontWeight: 400, textTransform: 'none' } }, ur)),
          h('input', { ...inp, value: val, onChange: e => this.updatePlanLateFee(pl.id, key, parseFloat(e.target.value) || 0) }),
        );
        return h('div', { style: { marginTop: 14, padding: '14px 16px', background: '#fffdf0', border: '1px solid #f0e0b0', borderRadius: 12 } },
          h('div', { style: { fontSize: 12, fontWeight: 700, color: '#7a5a10', marginBottom: 10, display: 'flex', justifyContent: 'space-between' } },
            h('span', {}, 'Late Fee Settings ', h('span', { className: 'ur', style: { fontWeight: 400, color: '#a26a10' } }, 'جرمانہ')),
            h('span', { style: { fontSize: 11, color: '#a26a10', fontWeight: 400 } }, 'Edits save instantly'),
          ),
          h('div', { style: { display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(130px,1fr))', gap: 10 } },
            fld('Grace Days', 'مہلت', 'graceDays', lf.graceDays || 0),
            fld('Flat Fee (Rs)', 'مقررہ', 'lateFeeFlat', lf.lateFeeFlat || 0),
            fld('Per-Day Fee (Rs)', 'یومیہ', 'lateFeePerDay', lf.lateFeePerDay || 0),
            fld('Max Fee (Rs)', 'زیادہ سے زیادہ', 'maxLateFee', lf.maxLateFee || 0),
          ),
        );
      })() : null,
      this.state.reportMonthPanel === pl.id ? (() => {
        const now = new Date();
        const idPart = (pl.id || '').replace(/^pl_/, '');
        const createdMs = parseInt(idPart, 36);
        const defaultDate = isFinite(createdMs) && createdMs > 0 ? new Date(createdMs) : (pl.startDate ? new Date(pl.startDate) : now);
        const defaultKey = defaultDate.getFullYear() + '-' + String(defaultDate.getMonth() + 1).padStart(2, '0');
        const monthKey = m => m.getFullYear() + '-' + String(m.getMonth() + 1).padStart(2, '0');
        const monthLabel = k => { const [y, m] = k.split('-'); return new Date(+y, +m - 1, 1).toLocaleDateString('en', { month: 'short', year: 'numeric' }); };
        const shortcuts = [];
        for (let i = 0; i <= 5; i++) {
          const d = new Date(now.getFullYear(), now.getMonth() + i, 1);
          shortcuts.push(monthKey(d));
        }
        if (!shortcuts.includes(defaultKey)) shortcuts.unshift(defaultKey);
        const current = pl.reportMonth || defaultKey;
        return h('div', { style: { marginTop: 14, padding: '14px 16px', background: '#f0f4ff', border: '1px solid #c7d2fe', borderRadius: 12 } },
          h('div', { style: { fontSize: 12, fontWeight: 700, color: '#3730a3', marginBottom: 8, display: 'flex', justifyContent: 'space-between', alignItems: 'center' } },
            h('span', {}, '📊 Report Month ', h('span', { className: 'ur', style: { fontWeight: 400, color: '#6366f1' } }, 'رپورٹ مہینہ')),
            pl.reportMonth ? h('button', { onClick: () => this.setPlanReportMonth(pl.id, null), style: { fontSize: 10, color: '#6366f1', background: 'transparent', border: 'none', cursor: 'pointer', fontWeight: 600 } }, '✕ Reset to default') : h('span', { style: { fontSize: 10, color: '#6366f1', fontWeight: 400 } }, 'Using creation month'),
          ),
          h('div', { style: { display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 10 } },
            shortcuts.map(k => h('button', { key: k, onClick: () => this.setPlanReportMonth(pl.id, k === defaultKey && !pl.reportMonth ? null : k), style: { padding: '6px 12px', borderRadius: 8, fontSize: 12, fontWeight: 600, cursor: 'pointer', background: current === k ? '#4f46e5' : '#ffffff', color: current === k ? 'white' : '#3730a3', border: '1px solid ' + (current === k ? '#4f46e5' : '#c7d2fe') } },
              monthLabel(k), k === defaultKey ? ' (default)' : '',
            )),
          ),
          h('div', { style: { fontSize: 11, color: '#6366f1' } }, 'Only affects Reports chart. All payment dates, schedules, and collection remain unchanged.'),
        );
      })() : null,
    );
  }

  renderProducts() {
    const h = this.h;
    const q = this.state.searchQuery.toLowerCase();
    const all = this.activeProducts();
    const stockFilter = this.state.stockFilter || 'all';
    let products = all.filter(p => !q || p.name.toLowerCase().includes(q) || (p.nameUr || '').includes(q) || (p.category || '').toLowerCase().includes(q));
    if (stockFilter === 'low') products = products.filter(p => (p.stock || 0) > 0 && (p.stock || 0) <= 5);
    else if (stockFilter === 'out') products = products.filter(p => (p.stock || 0) === 0);
    else if (stockFilter === 'in') products = products.filter(p => (p.stock || 0) > 0);
    products.sort((a, b) => (b.id || '').localeCompare(a.id || ''));
    const totalStock = all.reduce((s, p) => s + (p.stock || 0), 0);
    const totalValue = all.reduce((s, p) => s + (p.stock || 0) * (p.costPrice || p.price || 0), 0);
    const lowCount = all.filter(p => (p.stock || 0) > 0 && (p.stock || 0) <= 5).length;
    const outCount = all.filter(p => (p.stock || 0) === 0).length;
    const sfBtn = (label, val, cnt) => h('button', { key: val, onClick: () => this.setState({ stockFilter: val }), style: { padding: '6px 10px', borderRadius: 8, fontSize: 11, fontWeight: 600, background: stockFilter === val ? '#1a2b1f' : '#f4f1e6', color: stockFilter === val ? 'white' : '#3a4a3f', border: '1px solid ' + (stockFilter === val ? '#1a2b1f' : '#ece8dc') } }, label + (cnt > 0 ? ' · ' + cnt : ''));
    return h('div', { className: 'screen' },
      h('div', { style: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(130px,1fr))', gap: 10, marginBottom: 14 } },
        this.card([
          h('div', { style: { fontSize: 10, fontWeight: 700, color: '#7a7663', textTransform: 'uppercase', letterSpacing: '0.05em' } }, 'Total Units'),
          h('div', { className: 'mono', style: { fontSize: 20, fontWeight: 800, color: '#1a2b1f', marginTop: 2 } }, totalStock),
        ]),
        this.card([
          h('div', { style: { fontSize: 10, fontWeight: 700, color: '#7a7663', textTransform: 'uppercase', letterSpacing: '0.05em' } }, 'Stock Value'),
          h('div', { className: 'mono', style: { fontSize: 16, fontWeight: 800, color: '#0f6b4b', marginTop: 2 } }, this.fmtPKR(totalValue)),
        ]),
        lowCount > 0 ? this.card([
          h('div', { style: { fontSize: 10, fontWeight: 700, color: '#a26a10', textTransform: 'uppercase', letterSpacing: '0.05em' } }, 'Low Stock'),
          h('div', { className: 'mono', style: { fontSize: 20, fontWeight: 800, color: '#a26a10', marginTop: 2 } }, lowCount),
        ]) : null,
        outCount > 0 ? this.card([
          h('div', { style: { fontSize: 10, fontWeight: 700, color: '#a4362b', textTransform: 'uppercase', letterSpacing: '0.05em' } }, 'Out of Stock'),
          h('div', { className: 'mono', style: { fontSize: 20, fontWeight: 800, color: '#a4362b', marginTop: 2 } }, outCount),
        ]) : null,
      ),
      h('div', { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14, flexWrap: 'wrap', gap: 10 } },
        h('div', { style: { display: 'flex', gap: 6, flexWrap: 'wrap' } },
          sfBtn('All', 'all', all.length),
          sfBtn('In Stock', 'in', all.filter(p => (p.stock || 0) > 0).length),
          sfBtn('Low', 'low', lowCount),
          sfBtn('Out', 'out', outCount),
        ),
        h('button', { onClick: this.openAddProduct, style: { background: '#0f6b4b', color: 'white', padding: '10px 16px', borderRadius: 10, fontWeight: 600, fontSize: 13 } }, '＋ Add Product'),
      ),
      h('div', { style: { display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(220px,1fr))', gap: 12 } },
        products.map(p => {
          const sold = this.activePlans().filter(pl => pl.productId === p.id).length;
          const stock = p.stock || 0;
          const stockColor = stock === 0 ? '#a4362b' : stock <= 5 ? '#a26a10' : '#0f6b4b';
          const stockBg = stock === 0 ? '#fdecea' : stock <= 5 ? '#fdf2d9' : '#eaf5ee';
          const stockLabel = stock === 0 ? 'Out of stock' : stock <= 5 ? 'Low stock' : 'In stock';
          return h('div', { key: p.id, style: { background: '#ffffff', border: '1px solid ' + (stock === 0 ? '#f5cac2' : stock <= 5 ? '#f0d89a' : '#ece8dc'), borderRadius: 12, padding: 16 } },
            h('div', { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' } },
              h('div', { style: { fontSize: 34, marginBottom: 8 } }, p.emoji),
              h('div', { style: { display: 'flex', gap: 6, alignItems: 'center' } },
                h('span', { style: { fontSize: 10, fontWeight: 700, color: stockColor, background: stockBg, padding: '3px 8px', borderRadius: 6 } }, stockLabel),
                h('button', { onClick: () => this.openEditProduct(p.id), style: { width: 32, height: 32, borderRadius: 8, background: '#f4f1e6', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 14, flexShrink: 0 } }, '✎'),
              ),
            ),
            h('div', { style: { fontSize: 10, color: '#7a7663', textTransform: 'uppercase', letterSpacing: '0.05em', fontWeight: 700 } }, p.category),
            h('div', { style: { fontSize: 15, fontWeight: 700, marginTop: 2 } }, p.name),
            h('div', { className: 'ur', style: { fontSize: 12, color: '#7a7663' } }, p.nameUr),
            h('div', { className: 'mono', style: { fontSize: 18, fontWeight: 700, color: '#0f6b4b', marginTop: 10 } }, this.fmtPKR(p.price)),
            h('div', { style: { display: 'flex', justifyContent: 'space-between', marginTop: 8, paddingTop: 8, borderTop: '1px solid #f2eee2', fontSize: 11 } },
              h('span', { style: { color: '#7a7663' } }, 'Stock: ', h('span', { className: 'mono', style: { fontWeight: 700, color: stockColor } }, stock)),
              h('span', { style: { color: '#7a7663' } }, sold + ' sold'),
            ),
          );
        }),
      ),
    );
  }

  // The day a plan was made in the app (its id is pl_ + creation time in base 36),
  // so a backdated or edited start date doesn't move it to another month.
  // Plans whose id doesn't hold a time fall back to their start date.
  _planCreatedStr(pl) {
    const ms = parseInt(String(pl.id || '').replace(/^pl_/, ''), 36);
    if (isFinite(ms) && ms > 1577836800000 && ms < Date.now() + 86400000) return this._localDateStr(new Date(ms));
    return pl.startDate || '';
  }

  // [from, to] as local YYYY-MM-DD for a Plans period, or null for all time.
  _planPeriodRange(period) {
    const now = new Date();
    const ds = d => this._localDateStr(d);
    const y = now.getFullYear(), m = now.getMonth();
    if (period === 'today') return [ds(now), ds(now)];
    if (period === 'week') { const s = new Date(now); s.setDate(now.getDate() - ((now.getDay() + 6) % 7)); return [ds(s), ds(now)]; }
    if (period === 'month') return [ds(new Date(y, m, 1)), ds(new Date(y, m + 1, 0))];
    if (period === 'lastmonth') return [ds(new Date(y, m - 1, 1)), ds(new Date(y, m, 0))];
    if (period === '3months') return [ds(new Date(y, m - 2, 1)), ds(new Date(y, m + 1, 0))];
    if (period === 'year') return [ds(new Date(y, 0, 1)), ds(new Date(y, 11, 31))];
    return null;
  }

  renderPlans() {
    const h = this.h;
    const filter = this.state.planFilter || 'all';
    const q = this.state.searchQuery.toLowerCase();
    const products = this.state.products || [];
    const customers = this.state.customers || [];
    const prodOf = pl => products.find(x => x.id === pl.productId);
    const custOf = pl => customers.find(x => x.id === pl.customerId);
    const statCache = {};
    const statsOf = pl => statCache[pl.id] || (statCache[pl.id] = this.planStats(pl));

    let plans = this.activePlans().slice().sort((a, b) => (b.id || '').localeCompare(a.id || ''));
    if (q) plans = plans.filter(pl => {
      const c = custOf(pl);
      const p = prodOf(pl);
      return (c && (((c.name || '').toLowerCase().includes(q)) || ((c.nameUr || '').includes(q)) || ((c.phone || '').includes(q))))
        || (p && (p.name || '').toLowerCase().includes(q))
        || (pl.voucherNo || '').toLowerCase().includes(q)
        || (pl.imei || '').toLowerCase().includes(q)
        || (pl.chassisNo || '').toLowerCase().includes(q)
        || (pl.engineNo || '').toLowerCase().includes(q)
        || (pl.serialNo || '').toLowerCase().includes(q);
    });

    // Period (by sale date), product category and sort narrow everything below,
    // status counts and the summary included, so the numbers match the list.
    const period = this.state.planPeriod || 'all';
    const category = this.state.planCategory || '';
    const sort = this.state.planSort || 'newest';
    const from = this.state.planFrom || '';
    const to = this.state.planTo || '';
    const range = period === 'custom' ? [from || '0000-01-01', to || '9999-12-31'] : this._planPeriodRange(period);
    const catOf = pl => { const p = prodOf(pl); return (p && p.category) || 'Other'; };
    // Count a plan by the day it was made in the app, or by its start date.
    const dateBy = this.state.planDateBy === 'start' ? 'start' : 'made';
    const dateOf = pl => dateBy === 'start' ? (pl.startDate || '') : this._planCreatedStr(pl);
    const inScope = pl => (!range || (dateOf(pl) >= range[0] && dateOf(pl) <= range[1])) && (!category || catOf(pl) === category);
    plans = plans.filter(inScope);
    const isLate = pl => statsOf(pl).overdue.length > 0;
    const scoped = plans;
    if (filter === 'active') plans = plans.filter(p => p.status === 'active');
    if (filter === 'completed') plans = plans.filter(p => p.status === 'completed');
    if (filter === 'overdue') plans = plans.filter(isLate);
    const nextDue = pl => { const st = statsOf(pl); return pl.status === 'completed' || !st.next ? '9999-12-31' : (st.overdue[0] ? st.overdue[0].dueDate : st.next.dueDate); };
    if (sort === 'due') plans = plans.slice().sort((a, b) => nextDue(a).localeCompare(nextDue(b)));
    if (sort === 'remaining') plans = plans.slice().sort((a, b) => statsOf(b).remaining - statsOf(a).remaining);
    if (sort === 'overdue') plans = plans.slice().sort((a, b) => (statsOf(b).overdue.length - statsOf(a).overdue.length) || nextDue(a).localeCompare(nextDue(b)));

    const statuses = [['all', 'All', scoped.length], ['active', 'Active', scoped.filter(p => p.status === 'active').length], ['overdue', 'Overdue', scoped.filter(isLate).length], ['completed', 'Completed', scoped.filter(p => p.status === 'completed').length]];
    const allActive = this.activePlans();
    const catCount = {};
    allActive.forEach(pl => { const c = catOf(pl); catCount[c] = (catCount[c] || 0) + 1; });
    const usedCats = Object.keys(catCount).sort();
    const catOpts = category && !usedCats.includes(category) ? [...usedCats, category] : usedCats;
    const periods = [['all', 'All time'], ['today', 'Today'], ['week', 'This week'], ['month', 'This month'], ['lastmonth', 'Last month'], ['3months', 'Last 3 months'], ['year', 'This year'], ['custom', 'Custom dates…']];
    const sorts = [['newest', 'Newest first'], ['due', 'Next due date'], ['remaining', 'Most remaining'], ['overdue', 'Most overdue']];
    const filtered = period !== 'all' || !!category || sort !== 'newest' || filter !== 'all';

    const sum = plans.reduce((a, pl) => { const st = statsOf(pl); a.total += st.total; a.paid += st.paidAmount; a.rem += st.remaining; return a; }, { total: 0, paid: 0, rem: 0 });
    const periodLabel = (periods.find(x => x[0] === period) || periods[0])[1].replace('…', '');
    const limit = this.state.planLimit || 30;
    const shown = plans.slice(0, limit);
    const open = this.state.planOpen || {};
    const toggle = id => this.setState({ planOpen: { ...open, [id]: !open[id] } });

    const selWrap = (active, iconName, label, sel) => h('label', { className: 'fsel', style: { height: 42, display: 'flex', alignItems: 'center', gap: 7, padding: '0 10px 0 12px', borderRadius: 11, border: '1px solid ' + (active ? '#0f6b4b' : '#ece8dc'), background: active ? '#eaf5ee' : '#ffffff', color: active ? '#0f6b4b' : '#3a4a3f', fontSize: 13, fontWeight: 700, position: 'relative' } },
      icon(iconName, 16), h('span', { className: 'hide-sm', style: { position: 'absolute', width: 1, height: 1, overflow: 'hidden', clip: 'rect(0 0 0 0)' } }, label),
      sel, icon('chevronDown', 14, { style: { pointerEvents: 'none', marginLeft: -4 } }));
    const selStyle = { border: 'none', outline: 'none', background: 'transparent', color: 'inherit', font: 'inherit', fontWeight: 700, height: 40, paddingRight: 4, flex: 1, minWidth: 0, cursor: 'pointer' };
    const dateInput = (value, key, label) => h('label', { className: 'fsel', style: { height: 42, display: 'flex', alignItems: 'center', gap: 6, padding: '0 10px', borderRadius: 11, border: '1px solid #0f6b4b', background: '#ffffff', fontSize: 12, fontWeight: 700, color: '#0f6b4b' } }, label,
      h('input', { type: 'date', value, onChange: e => this.setState({ [key]: e.target.value }), style: { border: 'none', outline: 'none', background: 'transparent', font: 'inherit', fontSize: 13, color: '#1a2b1f', minWidth: 0, flex: 1 } }));

    const sumCard = (label, value, color) => h('div', { style: { background: '#ffffff', border: '1px solid #ece8dc', borderRadius: 14, padding: '14px 16px', minWidth: 0 } },
      h('div', { style: { fontSize: 12, fontWeight: 700, color: '#7a7663' } }, label),
      h('div', { className: 'mono', style: { fontSize: 20, fontWeight: 700, color: color || '#1a2b1f', marginTop: 4, letterSpacing: '-0.02em', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' } }, value));

    const kindIcon = p => !p ? 'box' : this.isPhoneCat(p.category) ? 'phone' : this.isVehicleCat(p.category) ? 'bike' : 'box';
    const row = pl => {
      const p = prodOf(pl); const c = custOf(pl); const st = statsOf(pl);
      const late = st.overdue.length > 0; const done = pl.status === 'completed';
      const tag = done ? ['Completed', '#eaf5ee', '#0f6b4b'] : late ? ['Overdue', '#fdecea', '#a4362b'] : ['Active', '#fdf2d9', '#7a5100'];
      const segs = pl.schedule.length <= 24;
      const nextS = st.next;
      const oldestLate = st.overdue[0];
      const nd = nextS ? this.dayDiff(nextS.dueDate) : null;
      const dueLabel = done || !nextS ? ['Paid off', '#7a7663'] : late ? [Math.abs(this.dayDiff(oldestLate.dueDate)) + ' days late', '#a4362b'] : nd === 0 ? ['Due today', '#a26a10'] : ['Due ' + this.fmtDate(nextS.dueDate), '#1a2b1f'];
      const isOpen = !!open[pl.id];
      return h('div', { key: pl.id, style: { borderTop: '1px solid #f2eee2' } },
        h('div', { className: 'plan-row', onClick: () => toggle(pl.id) },
          h('div', { className: 'pr-who', style: { display: 'flex', alignItems: 'center', gap: 12 } },
            h('div', { style: { width: 42, height: 42, borderRadius: 12, background: '#f4f1e6', color: '#3a4a3f', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 } }, icon(kindIcon(p), 20)),
            h('div', { style: { minWidth: 0 } },
              h('div', { style: { display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' } },
                h('span', { style: { fontWeight: 700, fontSize: 14.5 } }, c ? c.name : '—'),
                h('span', { style: { fontSize: 10.5, fontWeight: 800, letterSpacing: '0.03em', padding: '2px 8px', borderRadius: 20, background: tag[1], color: tag[2] } }, tag[0].toUpperCase()),
              ),
              h('div', { style: { fontSize: 12.5, color: '#7a7663', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' } }, (p ? p.name : 'Product') + (pl.voucherNo ? ' · ' : ''), pl.voucherNo ? h('span', { className: 'mono', style: { fontSize: 11.5 } }, pl.voucherNo) : null),
              period !== 'all' && dateOf(pl) ? h('div', { style: { fontSize: 11.5, color: '#0f6b4b', fontWeight: 700, marginTop: 2 } }, (dateBy === 'start' ? 'Started ' : 'Made ') + (() => { const d = new Date(dateOf(pl) + 'T00:00:00'); return d.toLocaleDateString('en-PK', d.getFullYear() === new Date().getFullYear() ? { day: 'numeric', month: 'short' } : { day: 'numeric', month: 'short', year: 'numeric' }); })()) : null,
            ),
          ),
          h('div', { className: 'pr-prog', style: { display: 'flex', flexDirection: 'column', gap: 6 } },
            segs
              ? h('div', { style: { display: 'flex', gap: 3 } }, pl.schedule.map(sc => {
                  const od = !sc.paid && this.dayDiff(sc.dueDate) < 0;
                  const nx = nextS && nextS.n === sc.n && !od;
                  return h('div', { key: sc.n, title: '#' + sc.n + ' · ' + (sc.paid ? 'paid' : od ? 'late' : 'due ' + this.fmtDate(sc.dueDate)), style: { flex: 1, height: 8, borderRadius: 3, background: sc.paid ? '#0f6b4b' : od ? '#d14b3f' : nx ? '#e0a526' : '#ece8dc' } });
                }))
              : h('div', { style: { height: 8, borderRadius: 4, background: '#ece8dc', overflow: 'hidden' } }, h('div', { style: { height: '100%', width: (st.progress * 100) + '%', background: '#0f6b4b' } })),
            h('div', { style: { fontSize: 12, color: '#7a7663', fontWeight: 600 } }, this.fmtPKR(st.paidAmount) + ' of ' + this.fmtPKR(st.total) + ' · ' + Math.round(st.progress * 100) + '%'),
          ),
          h('div', { className: 'pr-next' },
            h('div', { style: { fontSize: 13.5, fontWeight: 700, color: dueLabel[1] } }, dueLabel[0]),
            !done && nextS ? h('div', { className: 'mono', style: { fontSize: 12, color: '#7a7663' } }, this.fmtPKR((late ? oldestLate : nextS).amount) + (st.lateFees > 0 ? ' + ' + this.fmtPKR(st.lateFees) + ' fee' : '')) : null,
          ),
          h('div', { className: 'pr-rem' },
            h('div', { className: 'mono', style: { fontSize: 16, fontWeight: 700, color: late ? '#a4362b' : '#1a2b1f' } }, this.fmtPKR(st.remaining)),
            h('div', { style: { fontSize: 11, color: '#7a7663', fontWeight: 600 } }, 'remaining'),
          ),
          h('div', { className: 'pr-act', style: { display: 'flex', gap: 6, justifyContent: 'flex-end', alignItems: 'center' } },
            !done && nextS && c && c.phone ? h('a', { href: this.waPlanLink(c, p, pl, nextS), target: '_blank', rel: 'noopener', 'aria-label': 'WhatsApp reminder', title: 'Send reminder via WhatsApp', onClick: e => e.stopPropagation(), style: { width: 38, height: 38, borderRadius: 10, background: '#dcfce7', color: '#15803d', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' } }, icon('whatsapp', 17)) : null,
            !done && nextS ? h('button', { onClick: e => { e.stopPropagation(); this.openPayment(pl.id, (late ? oldestLate : nextS).n); }, style: { height: 38, padding: '0 14px', borderRadius: 10, background: '#0f6b4b', color: '#ffffff', fontWeight: 700, fontSize: 13 } }, 'Collect') : null,
            h('button', { 'aria-label': isOpen ? 'Hide plan details' : 'Show plan details', 'aria-expanded': isOpen, title: isOpen ? 'Hide details' : 'Details, schedule & actions', onClick: e => { e.stopPropagation(); toggle(pl.id); }, style: { width: 38, height: 38, borderRadius: 10, border: '1px solid #ece8dc', background: isOpen ? '#f4f1e6' : '#ffffff', color: '#3a4a3f', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' } }, icon('chevronDown', 18, { style: { transform: isOpen ? 'rotate(180deg)' : 'none', transition: 'transform .15s' } })),
          ),
        ),
        isOpen ? h('div', { style: { padding: '0 18px 16px', background: '#fdfcf8' } }, h('div', { style: { paddingTop: 14 } }, this.renderPlanCard(pl))) : null,
      );
    };

    return h('div', { className: 'screen', style: { display: 'flex', flexDirection: 'column', gap: 14 } },
      h('div', { className: 'filter-bar', style: { background: '#ffffff', border: '1px solid #ece8dc', borderRadius: 16, padding: 12, display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 10 } },
        h('div', { className: 'seg', role: 'group', 'aria-label': 'Status', style: { display: 'flex', background: '#f4f1e6', borderRadius: 12, padding: 4, gap: 2 } },
          statuses.map(([k, l, n]) => h('button', { key: k, onClick: () => this.setState({ planFilter: k }), 'aria-pressed': filter === k, style: { height: 36, padding: '0 13px', borderRadius: 9, fontSize: 13, fontWeight: 700, whiteSpace: 'nowrap', background: filter === k ? '#1a2b1f' : 'transparent', color: filter === k ? '#ffffff' : (k === 'overdue' && n > 0 ? '#a4362b' : '#3a4a3f') } }, l + ' ', h('span', { className: 'mono', style: { fontSize: 11.5, opacity: 0.8 } }, n))),
        ),
        h('div', { className: 'fdiv', style: { width: 1, height: 28, background: '#ece8dc' } }),
        selWrap(period !== 'all', 'calendar', 'Period',
          h('select', { 'aria-label': 'Period', value: period, onChange: e => this.setState({ planPeriod: e.target.value, planLimit: 30 }), style: selStyle }, ...periods.map(([k, l]) => h('option', { key: k, value: k }, l)))),
        period !== 'all' ? h('div', { role: 'group', 'aria-label': 'Count plans by', className: 'fsel', style: { height: 42, display: 'flex', alignItems: 'center', gap: 2, padding: 3, borderRadius: 11, background: '#f4f1e6' } },
          [['made', 'Made'], ['start', 'Started']].map(([k, l]) => h('button', { key: k, 'aria-pressed': dateBy === k, title: k === 'made' ? 'Plans created in this period' : 'Plans whose start date is in this period', onClick: () => this.setState({ planDateBy: k, planLimit: 30 }), style: { flex: 1, height: 36, padding: '0 12px', borderRadius: 9, fontSize: 12.5, fontWeight: 700, background: dateBy === k ? '#ffffff' : 'transparent', color: dateBy === k ? '#0f6b4b' : '#7a7663', boxShadow: dateBy === k ? '0 1px 2px rgba(26,43,31,0.12)' : 'none' } }, l))) : null,
        period === 'custom' ? dateInput(from, 'planFrom', 'From') : null,
        period === 'custom' ? dateInput(to, 'planTo', 'To') : null,
        selWrap(!!category, 'tag', 'Category',
          h('select', { 'aria-label': 'Category', value: category, onChange: e => this.setState({ planCategory: e.target.value, planLimit: 30 }), style: selStyle },
            h('option', { value: '' }, 'All categories'), ...catOpts.map(c => h('option', { key: c, value: c }, c + ' · ' + (catCount[c] || 0))))),
        selWrap(sort !== 'newest', 'sort', 'Sort',
          h('select', { 'aria-label': 'Sort', value: sort, onChange: e => this.setState({ planSort: e.target.value }), style: selStyle }, ...sorts.map(([k, l]) => h('option', { key: k, value: k }, l)))),
        filtered ? h('button', { onClick: () => this.setState({ planPeriod: 'all', planCategory: '', planSort: 'newest', planFilter: 'all', planFrom: '', planTo: '', planDateBy: 'made', planLimit: 30 }), style: { height: 36, padding: '0 10px', borderRadius: 10, color: '#7a7663', fontWeight: 700, fontSize: 13, display: 'inline-flex', alignItems: 'center', gap: 5 } }, icon('x', 14), 'Clear') : null,
      ),
      h('div', { className: 'sum-grid' },
        sumCard(period === 'all' ? 'Plans · All time' : (dateBy === 'start' ? 'Started · ' : 'Made · ') + periodLabel, String(plans.length)),
        sumCard('Sale value', this.fmtPKR(sum.total)),
        sumCard('Collected', this.fmtPKR(sum.paid), '#0f6b4b'),
        sumCard('Still to collect', this.fmtPKR(sum.rem)),
      ),
      h('section', { 'aria-label': 'Plans', style: { background: '#ffffff', border: '1px solid #ece8dc', borderRadius: 16, overflow: 'hidden' } },
        h('div', { className: 'plan-head', style: { padding: '11px 18px', fontSize: 11.5, fontWeight: 700, color: '#7a7663', letterSpacing: '0.05em', textTransform: 'uppercase' } },
          h('span', { className: 'pr-who' }, 'Customer & item'), h('span', { className: 'pr-prog' }, 'Progress'), h('span', { className: 'pr-next' }, 'Next due'), h('span', { className: 'pr-rem' }, 'Remaining'), h('span', { className: 'pr-act', style: { width: 1 } }),
        ),
        plans.length === 0
          ? h('div', { style: { padding: '40px 20px', textAlign: 'center', color: '#7a7663', fontSize: 14, borderTop: '1px solid #f2eee2' } },
              h('div', { style: { fontWeight: 700, color: '#1a2b1f', marginBottom: 4 } }, allActive.length ? 'No plans match these filters' : 'No plans yet'),
              allActive.length ? 'Try another period or category, or clear the filters.' : 'Create the first installment plan to see it here.')
          : shown.map(row),
        plans.length > shown.length
          ? h('div', { style: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, padding: '12px 18px', borderTop: '1px solid #f2eee2', fontSize: 13, color: '#7a7663', fontWeight: 600 } },
              h('span', null, 'Showing ' + shown.length + ' of ' + plans.length),
              h('button', { onClick: () => this.setState({ planLimit: limit + 30 }), style: { height: 40, padding: '0 16px', borderRadius: 10, border: '1px solid #ece8dc', background: '#ffffff', color: '#1a2b1f', fontWeight: 700, fontSize: 13 } }, 'Show 30 more'))
          : null,
      ),
    );
  }

  renderNewPlan() {
    const h = this.h;
    const np = this.state.newPlan;
    const set = (k, v) => this.setState({ newPlan: { ...np, [k]: v } });
    const product = this.state.products.find(p => p.id === np.productId);
    const total = parseFloat(np.totalPrice) || (product ? product.price : 0);
    const down = parseFloat(np.downPayment) || 0;
    const financed = Math.max(0, total - down);
    const _directAmt = parseFloat(np.interestAmount);
    const _hasDirect = np.interestAmount !== '' && np.interestAmount != null && !isNaN(_directAmt);
    const profit = Math.max(0, _hasDirect ? _directAmt : financed * Math.min(parseFloat(np.interest) || 0, 100) / 100);
    const installAmt = parseFloat(np.installmentAmount) || 0;
    const total2Pay = Math.max(0, financed + profit);
    let fullInst = 0, remainder = 0, months, monthly;
    if (installAmt > 0 && total2Pay > 0) {
      fullInst = Math.floor(total2Pay / installAmt);
      remainder = Math.round(total2Pay % installAmt);
      months = remainder > 0 ? fullInst + 1 : fullInst;
      monthly = installAmt;
    } else {
      months = parseInt(np.customMonths || np.months) || 6;
      monthly = months > 0 ? Math.round(total2Pay / months) : 0;
    }
    const inpStyle = { width: '100%', border: '1px solid #ece8dc', borderRadius: 10, padding: '10px 12px', fontSize: 14, background: '#fdfcf8', outline: 'none' };
    const field = (label, ur, node) => h('div', {},
      h('div', { style: { fontSize: 12, fontWeight: 600, color: '#3a4a3f', marginBottom: 6 } }, label, ' ', h('span', { className: 'ur', style: { color: '#7a7663', fontWeight: 400 } }, ur)),
      node,
    );
    const isMobile = product && this.isPhoneCat(product.category);
    const isVehicle = product && this.isVehicleCat(product.category);
    const isElectrical = product && this.isElectricalCat(product.category);
    const freqLabel = np.frequency === 'days' ? (np.frequencyDays + '-day') : 'Monthly';
    return h('div', { className: 'screen', style: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(300px,1fr))', gap: 16 } },
      this.card([
        h('div', { style: { fontSize: 18, fontWeight: 700, marginBottom: 4 } }, 'Create Installment Plan'),
        h('div', { style: { fontSize: 13, color: '#7a7663', marginBottom: 20 } }, 'Enter the deal terms. Preview updates live on the right.'),
        h('div', { style: { display: 'grid', gap: 16 } },
          field('Customer', 'گاہک', h('select', { value: np.customerId, onChange: e => set('customerId', e.target.value), style: inpStyle }, h('option', { value: '' }, 'Select customer…'), this.activeCustomers().map(c => h('option', { key: c.id, value: c.id }, c.name + ' · ' + c.phone)))),
          field('Product', 'مصنوعات', h('select', { value: np.productId, onChange: e => { const p = this.state.products.find(x => x.id === e.target.value); this.setState({ newPlan: { ...np, productId: e.target.value, totalPrice: p ? String(p.price) : '' } }); }, style: inpStyle }, h('option', { value: '' }, 'Select product…'), this.activeProducts().map(p => h('option', { key: p.id, value: p.id }, p.name + ' — ' + this.fmtPKR(p.price))))),
          h('div', { style: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 } },
            field('Sale Price (Rs)', 'فروخت قیمت', h('input', { type: 'number', value: np.totalPrice, onChange: e => set('totalPrice', e.target.value), placeholder: 'e.g. 165000', style: inpStyle })),
            field('Down Payment (Rs)', 'ایڈوانس', h('input', { type: 'number', value: np.downPayment, onChange: e => set('downPayment', e.target.value), placeholder: '0', style: inpStyle })),
          ),
          (() => {
            const t = parseFloat(np.totalPrice) || 0;
            const d = parseFloat(np.downPayment) || 0;
            const fin = Math.max(0, t - d);
            return h('div', { style: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 } },
              field('Profit Rs', 'منافع رقم', h('input', { type: 'number', min: 0, value: np.interestAmount, onChange: e => { const raw = e.target.value; const amt = parseFloat(raw) || 0; const pct = fin > 0 ? (amt / fin) * 100 : 0; this.setState({ newPlan: { ...np, interestAmount: raw, interest: fin > 0 ? String(Math.round(pct * 100) / 100) : np.interest } }); }, placeholder: 'e.g. 5000', style: inpStyle })),
              field('Markup %', 'منافع %', h('input', { type: 'number', max: 100, min: 0, value: np.interest, onChange: e => { const raw = e.target.value; const pct = Math.min(parseFloat(raw) || 0, 100); const amt = Math.round(fin * pct / 100); this.setState({ newPlan: { ...np, interest: (parseFloat(raw) > 100 ? '100' : raw), interestAmount: fin > 0 ? String(amt) : np.interestAmount } }); }, placeholder: '12', style: inpStyle })),
            );
          })(),
          field('Installments', 'اقساط کی تعداد',
            h('div', { style: { display: 'grid', gap: 8 } },
              h('div', { style: { display: 'flex', gap: 4, flexWrap: 'wrap' } },
                [3,6,9,12,18,24].map(m => h('button', { key: m, type: 'button', onClick: () => { set('months', m); set('customMonths', ''); }, style: { padding: '9px 12px', borderRadius: 8, fontSize: 13, fontWeight: 600, background: !np.customMonths && np.months === m ? '#0f6b4b' : '#fdfcf8', color: !np.customMonths && np.months === m ? 'white' : '#3a4a3f', border: '1px solid ' + (!np.customMonths && np.months === m ? '#0f6b4b' : '#ece8dc') } }, m)),
                h('input', { type: 'number', value: np.customMonths, onChange: e => set('customMonths', e.target.value), placeholder: 'Custom…', style: { ...inpStyle, width: 80, padding: '9px 10px' } }),
              ),
              h('div', { style: { display: 'flex', gap: 6 } },
                h('button', { type: 'button', onClick: () => set('frequency', 'monthly'), style: { flex: 1, padding: '7px 10px', borderRadius: 8, fontSize: 12, fontWeight: 600, background: np.frequency === 'monthly' ? '#1a2b1f' : '#fdfcf8', color: np.frequency === 'monthly' ? 'white' : '#3a4a3f', border: '1px solid ' + (np.frequency === 'monthly' ? '#1a2b1f' : '#ece8dc') } }, 'Monthly'),
                h('button', { type: 'button', onClick: () => set('frequency', 'days'), style: { flex: 1, padding: '7px 10px', borderRadius: 8, fontSize: 12, fontWeight: 600, background: np.frequency === 'days' ? '#1a2b1f' : '#fdfcf8', color: np.frequency === 'days' ? 'white' : '#3a4a3f', border: '1px solid ' + (np.frequency === 'days' ? '#1a2b1f' : '#ece8dc') } }, 'Every X days'),
                np.frequency === 'days' ? h('input', { type: 'number', min: 1, step: 1, value: np.frequencyDays, onChange: e => set('frequencyDays', e.target.value), onBlur: e => set('frequencyDays', this._freqDays(e.target.value)), placeholder: '30', style: { ...inpStyle, width: 70, padding: '7px 8px' } }) : null,
              ),
            ),
          ),
          field('Per-Installment Amount', 'قسط کی رقم',
            h('div', { style: { display: 'grid', gap: 8 } },
              h('input', { type: 'number', value: np.installmentAmount, onChange: e => set('installmentAmount', e.target.value), placeholder: 'e.g. 8000  (auto-calculates installments)', style: inpStyle }),
              installAmt > 0 && total2Pay > 0 ? h('div', { style: { background: '#eaf5ee', borderRadius: 8, padding: '8px 12px', fontSize: 12, color: '#0f6b4b', fontWeight: 600 } },
                remainder > 0
                  ? fullInst + ' × ' + this.fmtPKR(installAmt) + ' + 1 × ' + this.fmtPKR(remainder) + ' = ' + months + ' اقساط'
                  : fullInst + ' × ' + this.fmtPKR(installAmt) + ' = ' + months + ' اقساط'
              ) : h('div', { style: { fontSize: 11, color: '#7a7663' } }, 'Leave empty to use the installment count above'),
            ),
          ),
          field('Start Date', 'آغاز',
            h('div', { style: { display: 'grid', gap: 8 } },
              h('input', { type: 'date', value: np.startDate, onChange: e => set('startDate', e.target.value), style: inpStyle }),
              h('div', { style: { display: 'flex', gap: 6, flexWrap: 'wrap' } },
                (() => {
                  const today = new Date();
                  const firstOf = (y, m) => y + '-' + String(m + 1).padStart(2, '0') + '-01';
                  const shortcuts = [
                    ['Today', this.todayStr()],
                    ['This month', firstOf(today.getFullYear(), today.getMonth())],
                    ['Next month', firstOf(today.getMonth() === 11 ? today.getFullYear() + 1 : today.getFullYear(), (today.getMonth() + 1) % 12)],
                    ['+2 months', firstOf(today.getMonth() >= 10 ? today.getFullYear() + 1 : today.getFullYear(), (today.getMonth() + 2) % 12)],
                  ];
                  return shortcuts.map(([label, val]) => h('button', { key: label, type: 'button', onClick: () => set('startDate', val), style: { padding: '6px 10px', borderRadius: 8, fontSize: 11, fontWeight: 600, background: np.startDate === val ? '#0f6b4b' : '#fdfcf8', color: np.startDate === val ? 'white' : '#3a4a3f', border: '1px solid ' + (np.startDate === val ? '#0f6b4b' : '#ece8dc'), cursor: 'pointer' } }, label));
                })(),
              ),
            ),
          ),
          field('Deduct From Account', 'اکاؤنٹ منتخب کریں',
            (() => { const accs = this.getAccounts(); return accs.length > 0
              ? h('div', { style: { display: 'grid', gridTemplateColumns: accs.length <= 3 ? 'repeat(' + accs.length + ',1fr)' : 'repeat(2,1fr)', gap: 8 } },
                  accs.map(acc => { const active = np.accountId === acc.id; return h('button', { type: 'button', key: acc.id, onClick: () => set('accountId', acc.id), style: { padding: '10px 8px', borderRadius: 10, border: '1px solid ' + (active ? '#0f6b4b' : '#ece8dc'), background: active ? '#eaf5ee' : '#fdfcf8', fontSize: 12, fontWeight: 600, color: active ? '#0f6b4b' : '#3a4a3f', textAlign: 'center' } },
                    h('div', { style: { fontSize: 18, marginBottom: 4 } }, acc.emoji),
                    h('div', {}, acc.name),
                    h('div', { className: 'mono', style: { fontSize: 11, color: '#7a7663', marginTop: 2 } }, '📋 ' + this.fmtPKR(this.accPlanBal(acc.id))),
                  ); }),
                )
              : h('div', { style: { fontSize: 13, color: '#7a7663' } }, 'No accounts configured. Add in Settings.');
            })(),
          ),
          field('Sold by', 'فروخت کنندہ', this.sellerSelect(np.soldBy !== undefined ? np.soldBy : this.defaultSeller(), v => set('soldBy', v), inpStyle)),
          isMobile ? field('IMEI Number', 'آئی ایم ای آئی', h('div', {}, h('input', { value: np.imei, list: 'stock-imeis', onChange: e => set('imei', e.target.value), placeholder: '15-digit IMEI — pick from stock', style: { ...inpStyle, fontFamily: 'JetBrains Mono, monospace' } }), h('datalist', { id: 'stock-imeis' }, ((this.state.products.find(p => p.id === np.productId) || {}).units || []).filter(u => !u._deleted && u.status === 'in_stock' && u.imei).map(u => h('option', { key: u.id, value: u.imei }, u.imei2 ? 'IMEI2 ' + u.imei2 : ''))))) : null,
          isVehicle ? field('Chassis Number', 'چیسس نمبر', h('input', { value: np.chassisNo, onChange: e => set('chassisNo', e.target.value), placeholder: 'e.g. ABC1234567890', style: { ...inpStyle, fontFamily: 'JetBrains Mono, monospace' } })) : null,
          isVehicle ? field('Engine Number', 'انجن نمبر', h('input', { value: np.engineNo, onChange: e => set('engineNo', e.target.value), placeholder: 'e.g. G15A1234567', style: { ...inpStyle, fontFamily: 'JetBrains Mono, monospace' } })) : null,
          isElectrical ? field('Serial Number', 'سیریل نمبر', h('input', { value: np.serialNo, onChange: e => set('serialNo', e.target.value), placeholder: 'Serial / model number on the unit', style: { ...inpStyle, fontFamily: 'JetBrains Mono, monospace' } })) : null,
        ),
      ]),
      h('div', { style: { display: 'flex', flexDirection: 'column', gap: 16 } },
        h('div', { style: { background: '#0f6b4b', color: 'white', borderRadius: 16, padding: 20 } },
          h('div', { style: { fontSize: 12, opacity: 0.85, textTransform: 'uppercase', letterSpacing: '0.05em', fontWeight: 600 } }, freqLabel + ' Installment'),
          h('div', { className: 'ur', style: { fontSize: 13, opacity: 0.85 } }, 'قسط'),
          h('div', { className: 'mono', style: { fontSize: 34, fontWeight: 800, marginTop: 12, letterSpacing: '-0.02em' } }, this.fmtPKR(monthly)),
          h('div', { style: { fontSize: 12, opacity: 0.85, marginTop: 4 } }, months + ' installments · ' + freqLabel.toLowerCase()),
        ),
        h('div', { style: { background: '#fdfcf8', border: '1px solid #ece8dc', borderRadius: 16, padding: 20 } },
          [['Cash price', total], ['Down payment', down, '#0f6b4b'], ['Financed', financed], ['Profit', profit, '#a26a10'], ['Total payable', financed + profit + down]].map(([lbl, val, col], i) =>
            h('div', { key: i, style: { display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: i < 4 ? '1px solid #f2eee2' : 'none', fontSize: 13 } },
              h('span', { style: { color: '#5a6a5f' } }, lbl),
              h('span', { className: 'mono', style: { fontWeight: 700, color: col || '#1a2b1f' } }, this.fmtPKR(val)),
            )),
        ),
        h('button', { onClick: () => this.createPlan(), style: { background: '#0f6b4b', color: 'white', padding: 14, borderRadius: 12, fontSize: 14, fontWeight: 700 } }, 'Create Plan →'),
        h('button', { onClick: () => this.go('dashboard'), style: { background: 'transparent', color: '#7a7663', padding: 10, fontSize: 13, fontWeight: 500 } }, 'Cancel'),
      ),
    );
  }

  renderRecordPayment() { return this.h('div', { style: { padding: 40, color: '#7a7663', fontSize: 14 } }, 'Use the Collect / Record buttons on the dashboard or plan.'); }

  renderReports() {
    const h = this.h;
    const now = new Date();
    const curMonth = now.getMonth();
    const curYear = now.getFullYear();

    const totalReceived = this.activePlans().reduce((a, p) => a + this.planStats(p).paidAmount, 0);
    const totalOut = this.activePlans().reduce((a, p) => a + this.planStats(p).remaining, 0);

    const profitOf = (pl) => {
      const financed = Math.max(0, pl.total - (pl.down || 0));
      const scheduleTotal = (pl.schedule || []).reduce((s, x) => s + x.amount, 0);
      return Math.max(0, scheduleTotal - financed);
    };
    const totalProfit = this.activePlans().reduce((a, pl) => a + profitOf(pl), 0);
    const earnedProfit = this.activePlans().reduce((a, pl) => {
      const profit = profitOf(pl);
      const scheduleTotal = pl.schedule.reduce((s, x) => s + x.amount, 0) || 1;
      const paidTotal = pl.schedule.filter(s => s.paid).reduce((s, x) => s + this._cashPaid(x), 0);
      return a + profit * (paidTotal / scheduleTotal);
    }, 0);

    const monthlyData = {};
    for (let i = 0; i < 12; i++) {
      const d = new Date(curYear, i, 1);
      const key = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0');
      const label = d.toLocaleDateString('en', { month: 'short' });
      monthlyData[key] = { label, collected: 0, profitEarned: 0, plans: 0, down: 0 };
    }
    this.activePlans().forEach(pl => {
      const createdKey = (() => {
        if (pl.reportMonth) return pl.reportMonth;
        const idPart = (pl.id || '').replace(/^pl_/, '');
        const createdMs = parseInt(idPart, 36);
        const d = isFinite(createdMs) && createdMs > 0 ? new Date(createdMs) : (pl.startDate ? new Date(pl.startDate) : null);
        return d ? d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') : '';
      })();
      if (monthlyData[createdKey]) {
        monthlyData[createdKey].plans++;
        monthlyData[createdKey].down += pl.down || 0;
      }
      const profit = profitOf(pl);
      const scheduleTotal = pl.schedule.reduce((s, x) => s + x.amount, 0) || 1;
      const profitPerRupee = profit / scheduleTotal;
      pl.schedule.forEach(s => {
        if (s.paid && s.paidDate) {
          const mKey = s.paidDate.slice(0, 7);
          if (monthlyData[mKey]) {
            monthlyData[mKey].collected += this._cashPaid(s);
            monthlyData[mKey].profitEarned += this._cashPaid(s) * profitPerRupee;
          }
        }
      });
    });
    const monthKeys = Object.keys(monthlyData);
    const maxCollected = Math.max(...monthKeys.map(k => monthlyData[k].collected + monthlyData[k].down), 1);
    const curKey = curYear + '-' + String(curMonth + 1).padStart(2, '0');

    const expectedProfitData = {};
    for (let i = 0; i < 12; i++) {
      const d = new Date(curYear, i, 1);
      const key = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0');
      const label = d.toLocaleDateString('en', { month: 'short' });
      expectedProfitData[key] = { label, expected: 0 };
    }
    this.activePlans().forEach(pl => {
      const profit = profitOf(pl);
      const scheduleTotal = pl.schedule.reduce((s, x) => s + x.amount, 0) || 1;
      const profitPerRupee = profit / scheduleTotal;
      pl.schedule.forEach(s => {
        if (s.dueDate) {
          const mKey = s.dueDate.slice(0, 7);
          if (expectedProfitData[mKey]) {
            expectedProfitData[mKey].expected += s.amount * profitPerRupee;
          }
        }
      });
    });
    const epKeys = Object.keys(expectedProfitData);
    const maxExpected = Math.max(...epKeys.map(k => expectedProfitData[k].expected), 1);

    const planProfitData = {};
    for (let i = 0; i < 12; i++) {
      const d = new Date(curYear, i, 1);
      const key = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0');
      const label = d.toLocaleDateString('en', { month: 'short' });
      planProfitData[key] = { label, profit: 0 };
    }
    this.activePlans().forEach(pl => {
      const cKey = (() => {
        if (pl.reportMonth) return pl.reportMonth;
        const idPart2 = (pl.id || '').replace(/^pl_/, '');
        const createdMs2 = parseInt(idPart2, 36);
        const d2 = isFinite(createdMs2) && createdMs2 > 0 ? new Date(createdMs2) : (pl.startDate ? new Date(pl.startDate) : null);
        return d2 ? d2.getFullYear() + '-' + String(d2.getMonth() + 1).padStart(2, '0') : '';
      })();
      if (planProfitData[cKey]) {
        planProfitData[cKey].profit += profitOf(pl);
      }
    });
    const ppKeys = Object.keys(planProfitData);
    const maxPlanProfit = Math.max(...ppKeys.map(k => planProfitData[k].profit), 1);

    const byCat = {};
    this.activePlans().forEach(pl => { const p = this.state.products.find(x => x.id === pl.productId); if (p) byCat[p.category] = (byCat[p.category] || 0) + this.planStats(pl).total; });
    const catEntries = Object.entries(byCat).sort((a, b) => b[1] - a[1]);
    const catTotal = catEntries.reduce((a, [, v]) => a + v, 0) || 1;
    const catColors = ['#0f6b4b','#14a374','#3ba777','#a26a10','#d4a94a','#a4362b','#6b4a1a','#0a5138'];

    const tblHead = { fontSize: 11, color: '#7a7663', textTransform: 'uppercase', letterSpacing: '0.05em', fontWeight: 700, padding: '10px 8px', textAlign: 'right', borderBottom: '2px solid #ece8dc' };
    const tblCell = { fontSize: 13, fontWeight: 600, padding: '10px 8px', textAlign: 'right', borderBottom: '1px solid #f2eee2' };

    // ── Monthly Investment (Installments) ────────────────────────
    const investByMonth = {};
    this.activePlans().forEach(pl => {
      const createdKey = (() => {
        if (pl.reportMonth) return pl.reportMonth;
        const idPart = (pl.id || '').replace(/^pl_/, '');
        const createdMs = parseInt(idPart, 36);
        const d = isFinite(createdMs) && createdMs > 0 ? new Date(createdMs) : (pl.startDate ? new Date(pl.startDate) : null);
        return d ? d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') : '';
      })();
      if (!createdKey) return;
      if (!investByMonth[createdKey]) investByMonth[createdKey] = { label: '', financed: 0, collected: 0, plans: 0, down: 0, outstanding: 0 };
      const financed = Math.max(0, (pl.total || 0) - (pl.down || 0));
      const installmentPaid = (pl.schedule || []).filter(s => s.paid).reduce((a, s) => a + this._cashPaid(s), 0);
      const plRemaining = Math.max(0, financed - installmentPaid);
      investByMonth[createdKey].financed += financed;
      investByMonth[createdKey].collected += installmentPaid;
      investByMonth[createdKey].down += (pl.down || 0);
      investByMonth[createdKey].outstanding += plRemaining;
      investByMonth[createdKey].plans++;
      const [y, m] = createdKey.split('-');
      const d2 = new Date(Number(y), Number(m) - 1, 1);
      investByMonth[createdKey].label = d2.toLocaleDateString('en', { month: 'short', year: '2-digit' });
    });
    const investByMonthKeys = Object.keys(investByMonth).sort();
    const maxFinanced = Math.max(...investByMonthKeys.map(k => investByMonth[k].financed), 1);
    const totalFinanced = investByMonthKeys.reduce((s, k) => s + investByMonth[k].financed, 0);
    const totalCollectedBack = investByMonthKeys.reduce((s, k) => s + investByMonth[k].collected, 0);
    const totalStillOut = investByMonthKeys.reduce((s, k) => s + investByMonth[k].outstanding, 0);

    return h('div', { className: 'screen' },
      h('div', { style: { display: 'flex', justifyContent: 'flex-end', marginBottom: 12 } },
        h('button', { onClick: this.exportCSV, style: { background: '#f4f1e6', color: '#3a4a3f', padding: '10px 16px', borderRadius: 10, fontWeight: 600, fontSize: 13, display: 'flex', alignItems: 'center', gap: 6 } }, '⬇ Export CSV'),
      ),

      h('div', { style: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(200px,1fr))', gap: 14, marginBottom: 24 } },
        [['Collected', this.fmtPKR(totalReceived), '#0f6b4b', 'کل وصولی'],
         ['Outstanding', this.fmtPKR(totalOut), '#1a2b1f', 'باقی رقم'],
         ['Profit (expected)', this.fmtPKR(totalProfit), '#a26a10', 'متوقع منافع'],
         ['Profit (earned)', this.fmtPKR(earnedProfit), '#0f6b4b', 'حاصل شدہ منافع']].map(([l, v, c, ur], i) =>
          h('div', { key: i, style: { background: '#ffffff', border: '1px solid #ece8dc', borderRadius: 16, padding: 20 } },
            h('div', { style: { fontSize: 11, color: '#7a7663', textTransform: 'uppercase', letterSpacing: '0.05em', fontWeight: 600 } }, l),
            h('div', { className: 'ur', style: { fontSize: 10, color: '#7a7663' } }, ur),
            h('div', { className: 'mono', style: { fontSize: 26, fontWeight: 700, color: c, marginTop: 6, letterSpacing: '-0.02em' } }, v),
          )),
      ),

      h('div', { style: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(340px,1fr))', gap: 20 } },
        this.card([
          this.sectionHeader('Monthly Income', 'ماہانہ آمدنی'),
          h('div', { style: { display: 'flex', gap: 8, alignItems: 'flex-end', height: 200, paddingTop: 16 } },
            monthKeys.map(k => {
              const md = monthlyData[k];
              const isCur = k === curKey;
              const total = md.collected + md.down;
              return h('div', { key: k, style: { flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6 } },
                h('div', { className: 'mono', style: { fontSize: 10, color: '#5a6a5f', fontWeight: 600 } }, total >= 1000 ? Math.round(total / 1000) + 'k' : total),
                h('div', { style: { width: '100%', maxWidth: 36, background: isCur ? '#0f6b4b' : '#d9d5c7', borderRadius: '6px 6px 0 0', height: (total / maxCollected * 140) + 'px', minHeight: 4, transition: 'height .4s' } }),
                h('div', { style: { fontSize: 11, color: isCur ? '#0f6b4b' : '#7a7663', fontWeight: isCur ? 700 : 500 } }, md.label),
              );
            }),
          ),
        ]),
        this.card([
          this.sectionHeader('Sales by category', 'زمرہ جات'),
          h('div', { style: { display: 'flex', gap: 20, alignItems: 'center' } },
            h('svg', { width: 130, height: 130, viewBox: '0 0 42 42', style: { transform: 'rotate(-90deg)', flexShrink: 0 } },
              (() => { let offset = 0; return catEntries.map(([k, v], i) => { const pct = v / catTotal * 100; const el = h('circle', { key: k, cx: 21, cy: 21, r: 15.915, fill: 'transparent', stroke: catColors[i % catColors.length], strokeWidth: 6, strokeDasharray: pct + ' ' + (100 - pct), strokeDashoffset: -offset }); offset += pct; return el; }); })(),
            ),
            h('div', { style: { flex: 1 } },
              catEntries.map(([k, v], i) => h('div', { key: k, style: { display: 'flex', alignItems: 'center', gap: 8, padding: '5px 0', fontSize: 13 } },
                h('div', { style: { width: 12, height: 12, borderRadius: 3, background: catColors[i % catColors.length] } }),
                h('div', { style: { flex: 1 } }, k),
                h('div', { className: 'mono', style: { fontWeight: 700 } }, this.fmtPKR(v)),
              )),
            ),
          ),
        ]),
      ),

      h('div', { style: { height: 20 } }),
      this.card([
        this.sectionHeader('Expected Profit', 'متوقع منافع'),
        h('div', { style: { display: 'flex', gap: 8, alignItems: 'flex-end', height: 200, paddingTop: 16 } },
          epKeys.map(k => {
            const ep = expectedProfitData[k];
            const isCur = k === curKey;
            const val = Math.round(ep.expected);
            return h('div', { key: k, style: { flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6 } },
              h('div', { className: 'mono', style: { fontSize: 10, color: '#5a6a5f', fontWeight: 600 } }, val >= 1000 ? Math.round(val / 1000) + 'k' : val),
              h('div', { style: { width: '100%', maxWidth: 36, background: isCur ? '#a26a10' : '#e8dcc4', borderRadius: '6px 6px 0 0', height: (val / maxExpected * 140) + 'px', minHeight: 4, transition: 'height .4s' } }),
              h('div', { style: { fontSize: 11, color: isCur ? '#a26a10' : '#7a7663', fontWeight: isCur ? 700 : 500 } }, ep.label),
            );
          }),
        ),
      ]),

      h('div', { style: { height: 20 } }),
      this.card([
        this.sectionHeader('Profit by Plans', 'منافع بمطابق پلانز'),
        h('div', { style: { display: 'flex', gap: 8, alignItems: 'flex-end', height: 200, paddingTop: 16 } },
          ppKeys.map(k => {
            const pp = planProfitData[k];
            const isCur = k === curKey;
            const val = Math.round(pp.profit);
            return h('div', { key: k, style: { flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6 } },
              h('div', { className: 'mono', style: { fontSize: 10, color: '#5a6a5f', fontWeight: 600 } }, val >= 1000 ? Math.round(val / 1000) + 'k' : val),
              h('div', { style: { width: '100%', maxWidth: 36, background: isCur ? '#1a4a8f' : '#c4d8e8', borderRadius: '6px 6px 0 0', height: (val / maxPlanProfit * 140) + 'px', minHeight: 4, transition: 'height .4s' } }),
              h('div', { style: { fontSize: 11, color: isCur ? '#1a4a8f' : '#7a7663', fontWeight: isCur ? 700 : 500 } }, pp.label),
            );
          }),
        ),
      ]),

      h('div', { style: { height: 20 } }),
      this.card([
        this.sectionHeader('Monthly Breakdown', 'ماہانہ تفصیلات'),
        h('div', { style: { overflowX: 'auto' } },
          h('table', { style: { width: '100%', borderCollapse: 'collapse', minWidth: 500 } },
            h('thead', {},
              h('tr', {},
                h('th', { style: { ...tblHead, textAlign: 'left' } }, 'Month'),
                h('th', { style: tblHead }, 'Installments'),
                h('th', { style: tblHead }, 'Down Pmts'),
                h('th', { style: tblHead }, 'Profit Earned'),
                h('th', { style: tblHead }, 'New Plans'),
              ),
            ),
            h('tbody', {},
              monthKeys.slice().reverse().map(k => {
                const md = monthlyData[k];
                const isCur = k === curKey;
                return h('tr', { key: k, style: isCur ? { background: '#fdfcf8' } : {} },
                  h('td', { style: { ...tblCell, textAlign: 'left', fontWeight: isCur ? 700 : 600, color: isCur ? '#0f6b4b' : '#1a2b1f' } }, md.label, isCur ? ' ●' : ''),
                  h('td', { className: 'mono', style: { ...tblCell, color: '#0f6b4b' } }, this.fmtPKR(md.collected)),
                  h('td', { className: 'mono', style: tblCell }, this.fmtPKR(md.down)),
                  h('td', { className: 'mono', style: { ...tblCell, color: '#a26a10' } }, this.fmtPKR(Math.round(md.profitEarned))),
                  h('td', { className: 'mono', style: tblCell }, md.plans),
                );
              }),
            ),
          ),
        ),
      ]),

      investByMonthKeys.length > 0 ? h('div', { style: { height: 20 } }) : null,
      investByMonthKeys.length > 0 ? this.card([
        // Header row
        h('div', { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 14 } },
          h('div', {},
            this.sectionHeader('Monthly Investment', 'ماہانہ سرمایہ کاری'),
            h('div', { style: { fontSize: 12, color: '#7a7663', marginTop: 2 } },
              'How much was financed per month vs collected back',
            ),
          ),
          h('button', {
            onClick: () => {
              const shopName = (this.state.settings || {}).shopName || (this.state.settings || {}).businessName || 'Installments';
              let text = '💰 ' + shopName + ' — Monthly Investment Report\n';
              text += '📅 ' + new Date().toLocaleDateString('en-PK', { day: '2-digit', month: 'short', year: 'numeric' }) + '\n';
              text += '━━━━━━━━━━━━━━━━━━━\n';
              investByMonthKeys.forEach(k => {
                const im = investByMonth[k];
                const rate = im.financed > 0 ? Math.min(100, Math.round(im.collected / im.financed * 100)) : 0;
                text += im.label + ' (' + im.plans + ' plans): Financed ' + this.fmtPKR(im.financed) + ' | Collected ' + this.fmtPKR(im.collected) + ' | Outstanding ' + this.fmtPKR(im.outstanding) + ' (' + rate + '% collected)\n';
              });
              text += '━━━━━━━━━━━━━━━━━━━\n';
              text += 'Total Financed: ' + this.fmtPKR(totalFinanced) + '\n';
              text += 'Total Collected: ' + this.fmtPKR(totalCollectedBack) + '\n';
              text += 'Total Outstanding: ' + this.fmtPKR(totalStillOut) + '\n';
              if (navigator.clipboard) navigator.clipboard.writeText(text).then(() => alert('Investment report copied!'));
              else alert(text);
            },
            style: { padding: '6px 12px', borderRadius: 8, background: '#1a2b1f', color: '#fff', fontWeight: 700, fontSize: 11, border: 'none', cursor: 'pointer', flexShrink: 0 }
          }, '📋 Copy'),
        ),

        // Summary 3-cards
        h('div', { style: { display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8, marginBottom: 20 } },
          h('div', { style: { background: '#fef2f2', borderRadius: 12, padding: '10px 12px', border: '1px solid #fecaca', borderLeft: '3px solid #b91c1c' } },
            h('div', { style: { fontSize: 9, fontWeight: 700, color: '#b91c1c', textTransform: 'uppercase' } }, 'Financed / سرمایہ'),
            h('div', { className: 'mono', style: { fontSize: 14, fontWeight: 800, color: '#b91c1c', marginTop: 3 } }, this.fmtPKR(totalFinanced)),
            h('div', { style: { fontSize: 10, color: '#7a7663', marginTop: 2 } }, investByMonthKeys.reduce((s, k) => s + investByMonth[k].plans, 0) + ' plans'),
          ),
          h('div', { style: { background: '#f0fdf4', borderRadius: 12, padding: '10px 12px', border: '1px solid #bbf7d0', borderLeft: '3px solid #0f6b4b' } },
            h('div', { style: { fontSize: 9, fontWeight: 700, color: '#0f6b4b', textTransform: 'uppercase' } }, 'Collected / وصولی'),
            h('div', { className: 'mono', style: { fontSize: 14, fontWeight: 800, color: '#0f6b4b', marginTop: 3 } }, this.fmtPKR(totalCollectedBack)),
            h('div', { style: { fontSize: 10, color: '#7a7663', marginTop: 2 } }, totalFinanced > 0 ? Math.round(totalCollectedBack / totalFinanced * 100) + '% recovered' : '—'),
          ),
          h('div', { style: { background: '#fff7ed', borderRadius: 12, padding: '10px 12px', border: '1px solid #fed7aa', borderLeft: '3px solid #ea580c' } },
            h('div', { style: { fontSize: 9, fontWeight: 700, color: '#ea580c', textTransform: 'uppercase' } }, 'Outstanding / باقی'),
            h('div', { className: 'mono', style: { fontSize: 14, fontWeight: 800, color: '#ea580c', marginTop: 3 } }, this.fmtPKR(totalStillOut)),
            h('div', { style: { fontSize: 10, color: '#7a7663', marginTop: 2 } }, totalFinanced > 0 ? Math.round(totalStillOut / totalFinanced * 100) + '% pending' : '—'),
          ),
        ),

        // Per-month bar rows
        h('div', { style: { display: 'flex', flexDirection: 'column', gap: 12 } },
          investByMonthKeys.map(k => {
            const im = investByMonth[k];
            const outstanding = im.outstanding;
            const recoveryPct = im.financed > 0 ? Math.min(100, Math.round(im.collected / im.financed * 100)) : 0;
            const barWidth = Math.max(2, im.financed / maxFinanced * 100);
            const collectedBarWidth = im.financed > 0 ? Math.min(100, Math.max(0, im.collected / im.financed * 100)) : 0;
            return h('div', { key: k },
              h('div', { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 5 } },
                h('div', { style: { display: 'flex', alignItems: 'center', gap: 8 } },
                  h('span', { style: { fontSize: 12, fontWeight: 800, color: '#3a4a3f', width: 52 } }, im.label),
                  h('span', { style: { fontSize: 11, color: '#7a7663' } }, im.plans + (im.plans === 1 ? ' plan' : ' plans')),
                  recoveryPct >= 100
                    ? h('span', { style: { fontSize: 9, fontWeight: 700, background: '#dcfce7', color: '#15803d', padding: '1px 6px', borderRadius: 4 } }, '✓ Fully')
                    : recoveryPct > 0
                      ? h('span', { style: { fontSize: 9, fontWeight: 700, background: '#fef9c3', color: '#854d0e', padding: '1px 6px', borderRadius: 4 } }, recoveryPct + '%')
                      : h('span', { style: { fontSize: 9, fontWeight: 700, background: '#fee2e2', color: '#b91c1c', padding: '1px 6px', borderRadius: 4 } }, '0%'),
                ),
                h('div', { className: 'mono', style: { fontSize: 13, fontWeight: 800, color: '#b91c1c' } }, this.fmtPKR(im.financed)),
              ),
              // Nested bar: grey track → pink financed → green collected
              h('div', { style: { height: 10, borderRadius: 5, background: '#ece8dc', overflow: 'hidden', width: '100%' } },
                h('div', { style: { height: '100%', borderRadius: 5, background: '#fca5a5', width: barWidth + '%', transition: 'width .3s' } },
                  h('div', { style: { height: '100%', borderRadius: 5, background: '#0f6b4b', width: collectedBarWidth + '%', transition: 'width .3s' } }),
                ),
              ),
              h('div', { style: { display: 'flex', justifyContent: 'space-between', marginTop: 4 } },
                h('span', { style: { fontSize: 11, color: '#0f6b4b', fontWeight: 600 } }, '↩ ' + this.fmtPKR(im.collected) + ' collected'),
                outstanding > 0 ? h('span', { style: { fontSize: 11, color: '#ea580c', fontWeight: 600 } }, this.fmtPKR(outstanding) + ' pending') : null,
              ),
            );
          }),
        ),

        // Legend
        h('div', { style: { display: 'flex', gap: 16, marginTop: 14, paddingTop: 10, borderTop: '1px solid #f2eee2' } },
          h('div', { style: { display: 'flex', alignItems: 'center', gap: 5, fontSize: 11, color: '#7a7663' } },
            h('div', { style: { width: 10, height: 10, borderRadius: 2, background: '#fca5a5' } }),
            'Financed / سرمایہ',
          ),
          h('div', { style: { display: 'flex', alignItems: 'center', gap: 5, fontSize: 11, color: '#7a7663' } },
            h('div', { style: { width: 10, height: 10, borderRadius: 2, background: '#0f6b4b' } }),
            'Collected / وصولی',
          ),
        ),
      ]) : null,
    );
  }

  // Locked vs not, on Insights and the dashboard.
  renderLockCompare() {
    const h = this.h;
    const plans = this.activePlans();
    const fmt = n => this.fmtPKR(Math.round(n));
    const pct = (a, b) => (b > 0 ? Math.round(a / b * 100) : 0);
    const th = { textAlign: 'left', fontSize: 11, fontWeight: 700, color: '#7a7663', textTransform: 'uppercase', letterSpacing: '0.05em', padding: '8px 10px', borderBottom: '1px solid #ece8dc', whiteSpace: 'nowrap' };
    const td = { padding: '10px', borderBottom: '1px solid #f2eee2', fontSize: 13, verticalAlign: 'middle' };
    const num = { ...td, textAlign: 'right', fontFamily: "'JetBrains Mono', monospace", whiteSpace: 'nowrap' };
    // Locked vs not: a plan is handed over only once its phone is enrolled in Device Lock.
    const lockCmp = [{ label: 'With lock', plans: 0, paid: 0, onTime: 0, behind: 0, overdue: 0, atRisk: 0 }, { label: 'Without lock', plans: 0, paid: 0, onTime: 0, behind: 0, overdue: 0, atRisk: 0 }];
    plans.forEach(pl => {
      const g = lockCmp[pl.handedOver ? 0 : 1];
      const grace = (pl.lateFee && pl.lateFee.graceDays) || 0;
      let behind = false;
      g.plans++;
      pl.schedule.forEach(s => {
        if (s.paid && s.paidDate) {
          g.paid++;
          if (Math.round((new Date(s.paidDate) - new Date(s.dueDate)) / 86400000) <= grace) g.onTime++;
        } else if (!s.paid && this.dayDiff(s.dueDate) < 0) { behind = true; g.overdue += s.amount; }
      });
      if (behind) g.behind++;
      if (pl.status === 'active' && pl.schedule.some(s => !s.paid && this.dayDiff(s.dueDate) < -30)) g.atRisk++;
    });

    return this.card([
        this.sectionHeader('Lock vs no lock', 'لاک بمقابلہ بغیر لاک', h('button', { onClick: () => this.go('devices'), style: { color: '#0f6b4b', fontWeight: 600, fontSize: 12 } }, 'Device Lock →')),
        h('div', { style: { overflowX: 'auto' } },
          h('table', { style: { width: '100%', borderCollapse: 'collapse', minWidth: 420 } },
            h('thead', null, h('tr', null,
              h('th', { style: th }, ''), ...lockCmp.map(g => h('th', { key: g.label, style: { ...th, textAlign: 'right' } }, (g === lockCmp[0] ? '🔒 ' : '🔓 ') + g.label)))),
            h('tbody', null,
              ...[
                ['Plans', g => g.plans, null],
                ['Payments on time', g => g.paid ? pct(g.onTime, g.paid) + '%' : '—', (a, b) => a.paid && b.paid && pct(a.onTime, a.paid) !== pct(b.onTime, b.paid) ? (pct(a.onTime, a.paid) > pct(b.onTime, b.paid) ? 0 : 1) : null],
                ['Behind right now', g => g.plans ? pct(g.behind, g.plans) + '% · ' + g.behind : '—', (a, b) => a.plans && b.plans && pct(a.behind, a.plans) !== pct(b.behind, b.plans) ? (pct(a.behind, a.plans) < pct(b.behind, b.plans) ? 0 : 1) : null],
                ['Overdue amount', g => g.overdue ? fmt(g.overdue) : '—', null],
                ['30+ days late', g => g.atRisk || '—', null],
              ].map(([label, val, better]) => {
                const win = better ? better(lockCmp[0], lockCmp[1]) : null;
                return h('tr', { key: label },
                  h('td', { style: { ...td, fontWeight: 600 } }, label),
                  ...lockCmp.map((g, i) => h('td', { key: i, style: { ...num, color: win === i ? '#0f6b4b' : win === 1 - i ? '#a4362b' : undefined, fontWeight: win === i ? 700 : 400 } }, val(g))));
              }),
            ),
          )),
        h('div', { style: { fontSize: 11, color: '#7a7663', marginTop: 10 } },
          lockCmp[0].plans < 10
            ? 'Only ' + lockCmp[0].plans + ' plan' + (lockCmp[0].plans === 1 ? ' has' : 's have') + ' a lock so far, so this comparison firms up as more phones are locked at sale.'
            : 'Locked = the phone was enrolled in Device Lock at handover. Green = the better side.'),
      ]);
  }

  renderInsights() {
    const h = this.h;
    const { customers, products } = this.state;
    const plans = this.activePlans();
    const fmt = n => this.fmtPKR(Math.round(n));
    const pct = (a, b) => (b > 0 ? Math.round(a / b * 100) : 0);

    const weeks = [0, 1, 2, 3].map(i => ({ label: i === 0 ? 'This week' : 'Week ' + (i + 1), from: i * 7 + (i ? 1 : 0), to: (i + 1) * 7 + (i === 3 ? 2 : 0), amount: 0, count: 0 }));
    let next30 = 0, overdueAmt = 0, paidCount = 0, paidOnTime = 0;
    const perCustomer = {};
    const perProduct = {};
    const perSeller = {};

    plans.forEach(pl => {
      const st = this.planStats(pl);
      const grace = (pl.lateFee && pl.lateFee.graceDays) || 0;
      const cu = perCustomer[pl.customerId] || (perCustomer[pl.customerId] = { id: pl.customerId, overdueAmt: 0, overdueCount: 0, maxLate: 0, paid: 0, late: 0, remaining: 0 });
      cu.remaining += st.remaining;
      pl.schedule.forEach(s => {
        const diff = this.dayDiff(s.dueDate);
        if (!s.paid) {
          if (diff < 0) { overdueAmt += s.amount; cu.overdueAmt += s.amount; cu.overdueCount++; cu.maxLate = Math.max(cu.maxLate, -diff); }
          else if (diff <= 30) {
            next30 += s.amount;
            const w = weeks.find(x => diff >= x.from && diff <= x.to) || weeks[3];
            w.amount += s.amount; w.count++;
          }
        } else if (s.paidDate) {
          paidCount++; cu.paid++;
          const lateBy = Math.round((new Date(s.paidDate) - new Date(s.dueDate)) / 86400000);
          if (lateBy <= grace) paidOnTime++; else cu.late++;
        }
      });
      const p = products.find(x => x.id === pl.productId);
      const sk = pl.soldBy || '';
      const se = perSeller[sk] || (perSeller[sk] = { name: sk || 'Not set', plans: 0, sales: 0, cost: 0, collected: 0, overdue: 0, atRisk: 0 });
      se.plans++;
      se.sales += st.total;
      se.cost += p && p.costPrice ? Number(p.costPrice) : 0;
      se.collected += st.paidAmount;
      se.overdue += st.overdue.reduce((a, s) => a + s.amount, 0);
      if (pl.status === 'active' && pl.schedule.some(s => !s.paid && this.dayDiff(s.dueDate) < -30)) se.atRisk++;
      const key = pl.productId || 'none';
      const pp = perProduct[key] || (perProduct[key] = { name: p ? p.name : 'Deleted product', emoji: p ? p.emoji : '📦', units: 0, sales: 0, cost: 0, collected: 0 });
      pp.units++;
      pp.sales += st.total;
      pp.cost += p && p.costPrice ? Number(p.costPrice) : 0;
      pp.collected += st.paidAmount;
    });

    const active = plans.filter(pl => pl.status === 'active');
    const atRisk = active.filter(pl => pl.schedule.some(s => !s.paid && this.dayDiff(s.dueDate) < -30));

    const defaultRate = pct(atRisk.length, active.length);
    const onTimeRate = pct(paidOnTime, paidCount);

    const risky = Object.values(perCustomer)
      .filter(c => c.overdueCount > 0 || c.late > 0)
      .map(c => ({ ...c, score: Math.min(100, Math.round(c.maxLate * 0.8 + c.overdueCount * 10 + (c.paid ? c.late / c.paid : 0) * 30)), cust: customers.find(x => x.id === c.id) }))
      .filter(c => c.cust)
      .sort((a, b) => b.score - a.score)
      .slice(0, 8);

    const prodRows = Object.values(perProduct).map(r => ({ ...r, profit: r.sales - r.cost })).sort((a, b) => b.profit - a.profit);
    const totProfit = prodRows.reduce((a, r) => a + r.profit, 0);
    const sellerRows = Object.values(perSeller).map(r => ({ ...r, profit: r.sales - r.cost })).sort((a, b) => (a.name === 'Not set') - (b.name === 'Not set') || b.profit - a.profit);
    const maxWeek = Math.max(1, ...weeks.map(w => w.amount));
    const maxProfit = Math.max(1, ...prodRows.map(r => Math.abs(r.profit)));

    const stat = (label, ur, value, sub, color) => h('div', { style: { background: '#ffffff', border: '1px solid #ece8dc', borderRadius: 12, padding: '14px 16px 12px' } },
      h('div', { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 6 } },
        h('div', { style: { fontSize: 11, fontWeight: 700, color, textTransform: 'uppercase', letterSpacing: '0.06em', display: 'flex', alignItems: 'center', gap: 6 } }, h('span', { style: { width: 7, height: 7, borderRadius: 2, background: color } }), label),
        h('div', { className: 'ur', style: { fontSize: 11, color: '#7a7663' } }, ur),
      ),
      h('div', { className: 'mono kpi-val', style: { fontSize: 24, fontWeight: 700, marginTop: 4, letterSpacing: '-0.02em' } }, value),
      h('div', { style: { fontSize: 11, color: '#7a7663', marginTop: 6, paddingTop: 8, borderTop: '1px solid #f2eee2' } }, sub),
    );
    const th = { textAlign: 'left', fontSize: 11, fontWeight: 700, color: '#7a7663', textTransform: 'uppercase', letterSpacing: '0.05em', padding: '8px 10px', borderBottom: '1px solid #ece8dc', whiteSpace: 'nowrap' };
    const td = { padding: '10px', borderBottom: '1px solid #f2eee2', fontSize: 13, verticalAlign: 'middle' };
    const num = { ...td, textAlign: 'right', fontFamily: "'JetBrains Mono', monospace", whiteSpace: 'nowrap' };
    const empty = t => h('div', { style: { padding: '18px 0', color: '#7a7663', fontSize: 13 } }, t);

    return h('div', { className: 'screen' },
      h('div', { className: 'kpi-grid', style: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(190px,1fr))', gap: 12, marginBottom: 16 } },
        stat('Next 30 days', 'اگلے 30 دن', fmt(next30), weeks.reduce((a, w) => a + w.count, 0) + ' installments expected', '#0f6b4b'),
        stat('Overdue now', 'بقایا', fmt(overdueAmt), Object.values(perCustomer).filter(c => c.overdueCount).length + ' customers behind', '#a4362b'),
        stat('Default rate', 'نادہندگی', defaultRate + '%', atRisk.length + ' of ' + active.length + ' active plans 30+ days late', defaultRate > 15 ? '#a4362b' : '#a26a10'),
        stat('Paid on time', 'بروقت ادائیگی', onTimeRate + '%', paidOnTime + ' of ' + paidCount + ' payments within grace', '#3a4a3f'),
      ),
      h('div', { style: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(340px,1fr))', gap: 12, marginBottom: 12 } },
        this.card([
          this.sectionHeader('Collection forecast', 'آنے والی وصولی', h('span', { className: 'mono', style: { fontSize: 13, fontWeight: 700, color: '#0f6b4b' } }, fmt(next30))),
          h('div', { style: { display: 'flex', flexDirection: 'column', gap: 12, marginTop: 10 } },
            ...weeks.map(w => h('div', { key: w.label },
              h('div', { style: { display: 'flex', justifyContent: 'space-between', fontSize: 12, marginBottom: 5 } },
                h('span', { style: { fontWeight: 600 } }, w.label, h('span', { style: { color: '#7a7663', fontWeight: 400 } }, ' · ' + w.count + ' due')),
                h('span', { className: 'mono', style: { fontWeight: 700 } }, fmt(w.amount)),
              ),
              h('div', { style: { height: 8, background: '#f4f1e6', borderRadius: 4, overflow: 'hidden' } },
                h('div', { style: { height: '100%', width: (w.amount / maxWeek * 100) + '%', background: '#0f6b4b', borderRadius: 4 } })),
            )),
            overdueAmt > 0 ? h('div', { style: { fontSize: 12, color: '#a4362b', paddingTop: 10, borderTop: '1px solid #f2eee2' } }, '+ ' + fmt(overdueAmt) + ' already overdue — not counted above') : null,
          ),
        ]),
        this.card([
          this.sectionHeader('Riskiest customers', 'خطرناک گاہک', this.canUse('reminders') && h('button', { onClick: () => this.go('reminders'), style: { color: '#a4362b', fontWeight: 600, fontSize: 12 } }, 'Remind →')),
          risky.length === 0 ? empty('✨ Nobody is behind.') :
          h('div', { style: { overflowX: 'auto' } },
            h('table', { style: { width: '100%', borderCollapse: 'collapse' } },
              h('thead', null, h('tr', null,
                h('th', { style: th }, 'Customer'), h('th', { style: { ...th, textAlign: 'right' } }, 'Overdue'), h('th', { style: { ...th, textAlign: 'right' } }, 'Late'), h('th', { style: { ...th, textAlign: 'right' } }, 'Risk'))),
              h('tbody', null, ...risky.map(r => h('tr', { key: r.id, className: 'row-link', onClick: () => this.go('customer', { id: r.id }), style: { cursor: 'pointer' } },
                h('td', { style: td },
                  h('div', { style: { fontWeight: 600 } }, r.cust.name),
                  h('div', { style: { fontSize: 11, color: '#7a7663' } }, r.overdueCount + ' unpaid · ' + r.late + '/' + r.paid + ' paid late')),
                h('td', { style: { ...num, color: '#a4362b', fontWeight: 700 } }, fmt(r.overdueAmt)),
                h('td', { style: num }, r.maxLate + 'd'),
                h('td', { style: { ...td, textAlign: 'right' } },
                  h('span', { style: { display: 'inline-block', minWidth: 38, textAlign: 'center', padding: '2px 8px', borderRadius: 6, fontSize: 12, fontWeight: 800, background: r.score >= 60 ? '#fbe5e2' : r.score >= 30 ? '#fdf2d9' : '#f4f1e6', color: r.score >= 60 ? '#a4362b' : r.score >= 30 ? '#a26a10' : '#3a4a3f' } }, r.score)),
              ))),
            )),
        ]),
      ),
      this.card([
        this.sectionHeader('Profit by product', 'اشیاء کے حساب سے منافع', h('span', { className: 'mono', style: { fontSize: 13, fontWeight: 700, color: '#0f6b4b' } }, fmt(totProfit))),
        prodRows.length === 0 ? empty('No plans yet.') :
        h('div', { style: { overflowX: 'auto' } },
          h('table', { style: { width: '100%', borderCollapse: 'collapse', minWidth: 560 } },
            h('thead', null, h('tr', null,
              h('th', { style: th }, 'Product'), h('th', { style: { ...th, textAlign: 'right' } }, 'Plans'), h('th', { style: { ...th, textAlign: 'right' } }, 'Sold for'), h('th', { style: { ...th, textAlign: 'right' } }, 'Cost'), h('th', { style: { ...th, textAlign: 'right' } }, 'Collected'), h('th', { style: { ...th, width: '28%' } }, 'Profit'))),
            h('tbody', null, ...prodRows.map(r => h('tr', { key: r.name },
              h('td', { style: { ...td, fontWeight: 600 } }, r.emoji + ' ' + r.name),
              h('td', { style: num }, r.units),
              h('td', { style: num }, fmt(r.sales)),
              h('td', { style: { ...num, color: '#7a7663' } }, r.cost ? fmt(r.cost) : '—'),
              h('td', { style: num }, pct(r.collected, r.sales) + '%'),
              h('td', { style: td },
                h('div', { style: { display: 'flex', alignItems: 'center', gap: 8 } },
                  h('div', { style: { flex: 1, height: 6, background: '#f4f1e6', borderRadius: 3, overflow: 'hidden' } },
                    h('div', { style: { height: '100%', width: (Math.abs(r.profit) / maxProfit * 100) + '%', background: r.profit >= 0 ? '#0f6b4b' : '#a4362b' } })),
                  h('span', { className: 'mono', style: { fontSize: 12, fontWeight: 700, minWidth: 84, textAlign: 'right', color: r.profit >= 0 ? '#0f6b4b' : '#a4362b' } }, fmt(r.profit)))),
            ))),
          )),
        h('div', { style: { fontSize: 11, color: '#7a7663', marginTop: 10 } }, 'Profit = total payable on the plan − product cost price. Set cost prices in Products for accurate numbers.'),
      ]),
      h('div', { style: { height: 12 } }),
      this.card([
        this.sectionHeader('By salesman', 'فروخت کنندہ کے حساب سے', null),
        sellerRows.length === 0 ? empty('No plans yet.') :
        h('div', { style: { overflowX: 'auto' } },
          h('table', { style: { width: '100%', borderCollapse: 'collapse', minWidth: 560 } },
            h('thead', null, h('tr', null,
              h('th', { style: th }, 'Sold by'), h('th', { style: { ...th, textAlign: 'right' } }, 'Plans'), h('th', { style: { ...th, textAlign: 'right' } }, 'Sold for'), h('th', { style: { ...th, textAlign: 'right' } }, 'Profit'), h('th', { style: { ...th, textAlign: 'right' } }, 'Collected'), h('th', { style: { ...th, textAlign: 'right' } }, 'Overdue'), h('th', { style: { ...th, textAlign: 'right' } }, '30+ days late'))),
            h('tbody', null, ...sellerRows.map(r => h('tr', { key: r.name },
              h('td', { style: { ...td, fontWeight: 600, color: r.name === 'Not set' ? '#7a7663' : undefined } }, r.name === 'Not set' ? 'Not set' : '👤 ' + r.name),
              h('td', { style: num }, r.plans),
              h('td', { style: num }, fmt(r.sales)),
              h('td', { style: { ...num, color: r.profit >= 0 ? '#0f6b4b' : '#a4362b', fontWeight: 700 } }, fmt(r.profit)),
              h('td', { style: num }, pct(r.collected, r.sales) + '%'),
              h('td', { style: { ...num, color: r.overdue ? '#a4362b' : '#7a7663' } }, r.overdue ? fmt(r.overdue) : '—'),
              h('td', { style: { ...num, color: r.atRisk ? '#a4362b' : '#7a7663' } }, r.atRisk || '—'),
            ))),
          )),
        sellerRows.some(r => r.name === 'Not set') ? h('div', { style: { fontSize: 11, color: '#7a7663', marginTop: 10 } }, 'Older plans have no salesman. Set it from the plan’s Edit button; new plans ask for it.') : null,
      ]),
      h('div', { style: { height: 12 } }),
      this.canUse('devices') && this.renderLockCompare(),
    );
  }

  renderReminders() {
    const h = this.h;
    let overdueList = [];
    this.activePlans().forEach(pl => {
      const c = this._planCustomer(pl);
      const p = this._planProduct(pl);
      pl.schedule.forEach(s => { const diff = this.dayDiff(s.dueDate); if (!s.paid && diff < 0) overdueList.push({ pl, s, c, p, diff }); });
    });
    overdueList.sort((a, b) => a.diff - b.diff);
    const waConnected = this.state.waStatus === 'ready';
    return h('div', { className: 'screen' },
      h('div', { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 } },
        h('div', { style: { fontSize: 14, color: '#7a7663' } }, overdueList.length + ' overdue installments need attention.'),
        overdueList.length > 0 ? h('button', { onClick: () => this.sendAllInstallmentReminders(), disabled: this.state.installmentAutoSending, style: { padding: '8px 16px', borderRadius: 10, background: this.state.installmentAutoSending ? '#94a3b8' : '#128C7E', color: 'white', fontWeight: 700, fontSize: 12, border: 'none', opacity: this.state.installmentAutoSending ? 0.7 : 1 } }, this.state.installmentAutoSending ? '⏳ Sending...' : '🤖 Auto Send All') : null,
      ),
      !waConnected && overdueList.length > 0 ? h('div', { style: { background: '#f59e0b15', border: '1px solid #f59e0b33', borderRadius: 10, padding: '10px 14px', marginBottom: 12, display: 'flex', alignItems: 'center', gap: 8, fontSize: 12 } },
        h('span', { style: { fontSize: 14 } }, '⚠️'),
        h('div', { style: { flex: 1, color: '#92400e' } }, 'WhatsApp not connected. Go to ', h('strong', {}, 'Udhar Book → WA'), ' button to scan QR for auto-send.'),
      ) : null,
      this.card([
        overdueList.length === 0 ? h('div', { style: { padding: '36px 0', textAlign: 'center' } },
          h('div', { style: { fontSize: 28 } }, '✨'),
          h('div', { style: { fontWeight: 700, fontSize: 15, marginTop: 6 } }, 'Nobody is late'),
          h('div', { className: 'ur', style: { fontSize: 13, color: '#7a7663' } }, 'کوئی قسط لیٹ نہیں'),
        ) : null,
        overdueList.map((r, i) => h('div', { key: i, style: { display: 'flex', gap: 12, padding: '14px 0', borderTop: i === 0 ? 'none' : '1px solid #f2eee2', alignItems: 'center', flexWrap: 'wrap' } },
          h('div', { style: { width: 44, height: 44, borderRadius: 12, background: r.c.color, display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, color: '#3a2f1a' } }, r.c.avatar),
          h('div', { style: { flex: 1, minWidth: 200 } },
            h('div', { style: { fontWeight: 700, fontSize: 15 } }, r.c.name + ' — ', h('span', { className: 'ur', style: { fontWeight: 400, fontSize: 13, color: '#7a7663' } }, r.c.nameUr)),
            h('div', { style: { fontSize: 12, color: '#a4362b', fontWeight: 500 } }, Math.abs(r.diff) + ' days late · ' + r.p.name + ' · ' + this.fmtPKR(r.s.amount)),
          ),
          h('div', { style: { display: 'flex', gap: 6, flexWrap: 'wrap' } },
            r.c.phone && h('a', { href: this.waLink(r.c.phone, r.c.name, r.s.amount, r.s.dueDate), target: '_blank', rel: 'noopener', style: { background: '#25D366', color: 'white', padding: '8px 12px', borderRadius: 8, fontSize: 12, fontWeight: 600, textDecoration: 'none', display: 'inline-flex', alignItems: 'center' } }, '💬 Manual'),
            h('button', { onClick: () => this.sendInstallmentReminder(r.c, r.pl, r.p, r.s), disabled: this.state.installmentAutoSending, style: { background: this.state.installmentAutoSending ? '#94a3b8' : '#0f6b4b', color: 'white', padding: '8px 12px', borderRadius: 8, fontSize: 12, fontWeight: 600 } }, '🤖 Auto'),
            h('a', { href: this.getPortalLink(r.c.phone), target: '_blank', rel: 'noopener', style: { background: '#f4f1e6', color: '#3a4a3f', padding: '8px 12px', borderRadius: 8, fontSize: 12, fontWeight: 600, textDecoration: 'none', display: 'inline-flex', alignItems: 'center' } }, '🔗 Portal'),
            r.c.phone ? h('a', { href: 'tel:' + r.c.phone, style: { background: '#f4f1e6', color: '#3a4a3f', padding: '8px 12px', borderRadius: 8, fontSize: 12, fontWeight: 600, textDecoration: 'none', display: 'inline-flex', alignItems: 'center' } }, '📞 Call') : null,
            h('button', { onClick: () => this.openPayment(r.pl.id, r.s.n), style: { background: '#0f6b4b', color: 'white', padding: '8px 12px', borderRadius: 8, fontSize: 12, fontWeight: 600 } }, 'Collect'),
          ),
        )),
      ]),
    );
  }

  renderSettings() {
    const h = this.h;
    const st = this.state.settings;
    const setS = (k, v) => this.setState({ settings: { ...st, [k]: v } });
    const inp = { border: '1px solid #ece8dc', borderRadius: 8, padding: '6px 10px', fontSize: 13, background: '#fdfcf8', outline: 'none', width: 100, textAlign: 'right' };
    const inpText = { ...inp, width: 'min(260px, 50vw)', textAlign: 'left', padding: '8px 10px' };
    const row = (l, ur, v) => h('div', { style: { display: 'flex', justifyContent: 'space-between', padding: '14px 0', borderTop: '1px solid #f2eee2', alignItems: 'center', gap: 12 } },
      h('div', { style: { minWidth: 0 } }, h('div', { style: { fontWeight: 600, fontSize: 14 } }, l), h('div', { className: 'ur', style: { fontSize: 12, color: '#7a7663' } }, ur)),
      h('div', { style: { color: '#3a4a3f', fontSize: 14 } }, v),
    );
    return h('div', { className: 'screen', style: { maxWidth: 720 } },
      this.card([
        h('div', { style: { fontSize: 16, fontWeight: 700, marginBottom: 8 } }, 'Business'),
        row('Business name', 'کاروبار کا نام', h('input', { value: st.businessName || '', onChange: e => setS('businessName', e.target.value), placeholder: 'e.g. Sadar Electronics', style: inpText })),
        row('Owner name', 'مالک', h('input', { value: st.ownerName || '', onChange: e => setS('ownerName', e.target.value), placeholder: 'e.g. Rehan Malik', style: inpText })),
        row('City', 'شہر', h('input', { value: st.city || '', onChange: e => setS('city', e.target.value), placeholder: 'e.g. Lahore', style: inpText })),
        row('Shop phone', 'دکان کا فون', h('input', { value: st.shopPhone || '', onChange: e => setS('shopPhone', e.target.value.replace(/[^0-9+ -]/g, '')), placeholder: 'Customers call this from their app', inputMode: 'tel', style: inpText })),
        row('Currency', 'کرنسی', 'Pakistani Rupee (Rs)'),
      ]),
      h('div', { style: { height: 16 } }),
      (() => {
        const slip = st.slip || {};
        const contacts = [0, 1, 2].map(i => (Array.isArray(slip.contacts) ? slip.contacts : this._slipShop().contacts)[i] || { role: '', name: '', phone: '' });
        const setSlip = (patch) => setS('slip', { ...slip, tagline: slip.tagline || '', address: slip.address || '', contacts, ...patch, updatedAt: new Date().toISOString() });
        const autoStamps = this._autoStamps();
        const typed = autoStamps.map((a, k) => [0, 1, 2, 3].map(i => ((Array.isArray(slip.stamps) && slip.stamps[k]) || [])[i] || ''));
        const setStampLine = (k, i, v) => setSlip({ stamps: typed.map((ls, kk) => (kk === k ? ls.map((x, ii) => (ii === i ? v : x)) : ls)) });
        const pickPhoto = (e) => {
          const f = e.target.files && e.target.files[0]; e.target.value = '';
          if (!f) return;
          const img = new Image();
          img.onload = () => {
            const side = 200, k = Math.min(img.width, img.height), cv = document.createElement('canvas');
            cv.width = cv.height = side;
            cv.getContext('2d').drawImage(img, (img.width - k) / 2, (img.height - k) / 2, k, k, 0, 0, side, side);
            URL.revokeObjectURL(img.src);
            setSlip({ photo: cv.toDataURL('image/jpeg', 0.85) });
          };
          img.src = URL.createObjectURL(f);
        };
        const setContact = (i, k, v) => setSlip({ contacts: contacts.map((c, j) => (j === i ? { ...c, [k]: v } : c)) });
        const cell = { ...inpText, width: '100%', minWidth: 0 };
        const sample = this.activePlans()[0];
        return this.card([
          h('div', { key: 'h', style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, marginBottom: 2 } },
            h('div', { style: { fontSize: 16, fontWeight: 700 } }, 'Slip header ', h('span', { className: 'ur', style: { fontSize: 13, fontWeight: 400, color: '#7a7663' } }, 'پرچی')),
            sample ? h('button', { onClick: () => this.openPlanSlip(sample.id), style: { padding: '7px 12px', borderRadius: 8, background: '#f4f1e6', fontSize: 12, fontWeight: 700 } }, '🧾 Preview') : null),
          h('div', { key: 's', style: { fontSize: 12, color: '#7a7663', marginBottom: 4 } }, 'Printed at the top of installment slips, Udhar slips and payment receipts.'),
          row('Tagline', 'ٹیگ لائن', h('input', { value: slip.tagline || '', onChange: e => setSlip({ tagline: e.target.value }), placeholder: DEFAULT_TAGLINE, style: inpText })),
          row('Address', 'پتہ', h('input', { value: slip.address || '', onChange: e => setSlip({ address: e.target.value }), placeholder: st.city || 'Shop address', style: inpText })),
          ...contacts.map((c, i) => h('div', { key: 'c' + i, style: { display: 'grid', gridTemplateColumns: '1fr 1.3fr 1fr', gap: 6, padding: '10px 0', borderTop: '1px solid #f2eee2' } },
            h('input', { value: c.role || '', onChange: e => setContact(i, 'role', e.target.value), placeholder: ['Proprietor', 'General Manager', 'Manager'][i], 'aria-label': 'Role ' + (i + 1), style: cell }),
            h('input', { value: c.name || '', onChange: e => setContact(i, 'name', e.target.value), placeholder: 'Name', 'aria-label': 'Name ' + (i + 1), style: cell }),
            h('input', { value: c.phone || '', onChange: e => setContact(i, 'phone', e.target.value.replace(/[^0-9+ -]/g, '')), placeholder: '03XX-XXXXXXX', inputMode: 'tel', 'aria-label': 'Phone ' + (i + 1), style: cell }))),
          h('div', { key: 'ph', style: { display: 'flex', alignItems: 'center', gap: 10, padding: '10px 0', borderTop: '1px solid #f2eee2' } },
            slip.photo ? h('img', { src: slip.photo, alt: '', style: { width: 48, height: 48, borderRadius: 10, objectFit: 'cover', border: '2px solid #0f6b4b' } }) : h('div', { style: { width: 48, height: 48, borderRadius: 10, background: '#f4f1e6', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 20 } }, '👤'),
            h('div', { style: { flex: 1, fontSize: 13, fontWeight: 600 } }, 'Photo on slips', h('div', { style: { fontSize: 11.5, color: '#7a7663', fontWeight: 400 } }, 'Shown at the top left instead of the logo')),
            h('label', { style: { padding: '7px 12px', borderRadius: 8, background: '#eaf5ee', color: '#0f6b4b', fontSize: 12, fontWeight: 700, cursor: 'pointer' } }, slip.photo ? 'Change' : 'Upload', h('input', { type: 'file', accept: 'image/*', onChange: pickPhoto, style: { display: 'none' } })),
            slip.photo ? h('button', { type: 'button', onClick: () => setSlip({ photo: '' }), style: { padding: '7px 10px', borderRadius: 8, background: '#fdecea', color: '#a4362b', fontSize: 12, fontWeight: 700 } }, '✕') : null),
          h('div', { key: 'stp', style: { padding: '10px 0 0', borderTop: '1px solid #f2eee2' } },
            h('div', { style: { fontSize: 13, fontWeight: 600, marginBottom: 2 } }, '🔵 Stamps ', h('span', { className: 'ur', style: { fontSize: 12, fontWeight: 400, color: '#7a7663' } }, 'مہر')),
            h('div', { style: { fontSize: 11.5, color: '#7a7663', marginBottom: 6 } }, 'One stamp per manager, and one for the first contact alone. Grey text is used unless you type over it.'),
            ...autoStamps.map((a, k) => h('div', { key: 'sk' + k, style: { border: '1.5px dashed #2b45b8', borderRadius: 10, padding: '8px 10px 2px', marginBottom: 8 } },
              h('div', { style: { fontSize: 12, fontWeight: 800, color: '#2b45b8', marginBottom: 6 } }, 'Stamp · ' + a.label),
              ...[0, 1, 2, 3].map(i => h('input', { key: i, value: typed[k][i], onChange: e => setStampLine(k, i, e.target.value), placeholder: a.lines[i] || '', style: { ...cell, marginBottom: 6, fontWeight: i === 0 ? 800 : 500, color: '#2b45b8' } }))))),
        ]);
      })(),
      h('div', { style: { height: 16 } }),
      this.card([
        h('div', { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 } },
          h('div', {},
            h('div', { style: { fontSize: 16, fontWeight: 700 } }, 'Payment Accounts'),
            h('div', { className: 'ur', style: { fontSize: 12, color: '#7a7663' } }, 'ادائیگی اکاؤنٹس'),
          ),
          h('button', { type: 'button', onClick: () => this.setState({ addAccountOpen: !this.state.addAccountOpen, newAccount: { name: '', nameUr: '', emoji: '💰', balance: '' } }), style: { padding: '6px 12px', borderRadius: 8, background: '#eaf5ee', color: '#0f6b4b', fontWeight: 600, fontSize: 12 } }, '+ Add'),
        ),
        h('div', { style: { fontSize: 12, color: '#7a7663', marginBottom: 8 } }, 'Accounts where you receive payments. Base balance is your opening amount.'),
        ...this.getAccounts().map(acc =>
          h('div', { key: acc.id, style: { display: 'flex', alignItems: 'center', gap: 10, padding: '12px 0', borderTop: '1px solid #f2eee2' } },
            h('div', { style: { fontSize: 20, width: 36, textAlign: 'center', flexShrink: 0 } }, acc.emoji),
            h('div', { style: { flex: 1, minWidth: 0 } },
              h('div', { style: { fontWeight: 600, fontSize: 14 } }, acc.name),
              acc.nameUr ? h('div', { className: 'ur', style: { fontSize: 12, color: '#7a7663' } }, acc.nameUr) : null,
              h('div', { style: { display: 'flex', gap: 8, marginTop: 2, fontSize: 10, fontWeight: 600 } },
                h('span', { className: 'mono', style: { color: this.accExpenseBal(acc.id) >= 0 ? '#0f6b4b' : '#b91c1c' } }, '💰 ' + this.fmtPKR(this.accExpenseBal(acc.id))),
                h('span', { className: 'mono', style: { color: '#0f6b4b' } }, '📋 ' + this.fmtPKR(this.accPlanBal(acc.id))),
                h('span', { className: 'mono', style: { color: this.accUdharBal(acc.id) >= 0 ? '#3b82f6' : '#b91c1c' } }, '🤝 ' + this.fmtPKR(this.accUdharBal(acc.id))),
              ),
            ),
            h('div', { style: { display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0 } },
              h('span', { style: { fontSize: 11, color: '#7a7663' } }, 'Base:'),
              h('input', { type: 'number', value: acc.balance || '', onChange: e => { const val = e.target.value; this.setState({ settings: { ...this.state.settings, accounts: (this.state.settings.accounts || []).map(a => a.id === acc.id ? { ...a, balance: val === '' ? 0 : parseFloat(val) || 0 } : a) } }); }, placeholder: '0', style: { ...inp, width: 80 } }),
              h('button', { type: 'button', onClick: () => { if (!confirm('Delete account "' + acc.name + '"?')) return; this.setState({ settings: { ...this.state.settings, accounts: (this.state.settings.accounts || []).map(a => a.id === acc.id ? { ...a, _deleted: true } : a) } }); }, style: { padding: '4px 8px', borderRadius: 6, background: '#fdecea', color: '#a4362b', fontSize: 12, fontWeight: 600 } }, '✕'),
            ),
          ),
        ),
        this.state.addAccountOpen ? h('div', { style: { borderTop: '1px solid #f2eee2', padding: '12px 0', display: 'flex', flexDirection: 'column', gap: 8 } },
          h('div', { style: { display: 'flex', gap: 8 } },
            h('input', { value: this.state.newAccount.emoji, onChange: e => this.setState({ newAccount: { ...this.state.newAccount, emoji: e.target.value } }), placeholder: '💰', style: { ...inp, width: 44, textAlign: 'center', fontSize: 18 } }),
            h('input', { value: this.state.newAccount.name, onChange: e => this.setState({ newAccount: { ...this.state.newAccount, name: e.target.value } }), placeholder: 'Account name', style: { ...inp, flex: 1 } }),
          ),
          h('div', { style: { display: 'flex', gap: 8 } },
            h('input', { value: this.state.newAccount.nameUr, onChange: e => this.setState({ newAccount: { ...this.state.newAccount, nameUr: e.target.value } }), placeholder: 'اردو نام (optional)', className: 'ur', style: { ...inp, flex: 1 } }),
            h('input', { type: 'number', value: this.state.newAccount.balance, onChange: e => this.setState({ newAccount: { ...this.state.newAccount, balance: e.target.value } }), placeholder: 'Base balance', style: { ...inp, width: 100 } }),
          ),
          h('div', { style: { display: 'flex', gap: 8 } },
            h('button', { type: 'button', onClick: () => this.setState({ addAccountOpen: false }), style: { flex: 1, padding: '8px 12px', borderRadius: 8, background: '#f4f1e6', fontWeight: 600, fontSize: 12 } }, 'Cancel'),
            h('button', { type: 'button', onClick: () => {
              const na = this.state.newAccount;
              if (!na.name.trim()) { alert('Account name is required'); return; }
              const id = 'acc_' + Date.now().toString(36);
              const acc = { id, name: na.name.trim(), nameUr: na.nameUr.trim(), emoji: na.emoji || '💰', balance: parseFloat(na.balance) || 0 };
              this.setState({ settings: { ...this.state.settings, accounts: [...(this.state.settings.accounts || []), acc] }, addAccountOpen: false, newAccount: { name: '', nameUr: '', emoji: '💰', balance: '' } });
            }, style: { flex: 2, padding: '8px 12px', borderRadius: 8, background: '#0f6b4b', color: 'white', fontWeight: 700, fontSize: 12 } }, '✓ Add Account'),
          ),
        ) : null,
      ]),
      h('div', { style: { height: 16 } }),
      this.card([
        h('div', { style: { fontSize: 16, fontWeight: 700, marginBottom: 4 } }, 'Late Fee Rules'),
        h('div', { style: { fontSize: 12, color: '#7a7663', marginBottom: 8 } }, 'Defaults for new plans.'),
        row('Grace period (days)', 'مہلت کے دن', h('input', { type: 'number', value: st.graceDays, onChange: e => setS('graceDays', parseInt(e.target.value) || 0), style: inp })),
        row('Flat late fee (Rs)', 'مقررہ جرمانہ', h('input', { type: 'number', value: st.lateFeeFlat, onChange: e => setS('lateFeeFlat', parseFloat(e.target.value) || 0), style: inp })),
        row('Per-day late fee (Rs)', 'یومیہ جرمانہ', h('input', { type: 'number', value: st.lateFeePerDay, onChange: e => setS('lateFeePerDay', parseFloat(e.target.value) || 0), style: inp })),
        row('Maximum late fee (Rs)', 'زیادہ سے زیادہ', h('input', { type: 'number', value: st.maxLateFee, onChange: e => setS('maxLateFee', parseFloat(e.target.value) || 0), style: inp })),
      ]),
      h('div', { style: { height: 16 } }),
      this.card([
        h('div', { style: { fontSize: 16, fontWeight: 700, marginBottom: 8 } }, 'Notifications'),
        row('WhatsApp reminders', 'واٹس ایپ', 'Enabled · 2 days before'),
        row('Overdue alerts', 'یاد دہانی', 'Daily'),
        row('Receipt printing', 'رسید', 'Thermal 58mm'),
      ]),
      h('div', { style: { height: 16 } }),
      this.card([
        h('div', { style: { fontSize: 16, fontWeight: 700, marginBottom: 4 } }, 'Customer Portal'),
        h('div', { className: 'ur', style: { fontSize: 12, color: '#7a7663', marginBottom: 8 } }, 'کسٹمر پورٹل'),
        h('div', { style: { fontSize: 12, color: '#7a7663', marginBottom: 12 } }, 'Share this link with customers so they can check their installment details, payment status, and remaining balance.'),
        h('div', { style: { display: 'flex', alignItems: 'center', gap: 8, padding: '12px', background: '#f4f6f3', borderRadius: 10, border: '1px solid #e6eae5' } },
          h('div', { style: { flex: 1, fontSize: 12, color: '#3a4a3f', fontFamily: 'monospace', wordBreak: 'break-all' } }, (typeof window !== 'undefined' ? window.location.origin : '') + '/portal?phone=CUSTOMER_PHONE'),
          h('button', { type: 'button', onClick: () => { const link = (typeof window !== 'undefined' ? window.location.origin : '') + '/portal'; if (navigator.clipboard) navigator.clipboard.writeText(link).then(() => alert('Portal base link copied!\nپورٹل لنک کاپی ہو گیا')); else prompt('Copy this link:', link); }, style: { padding: '8px 14px', borderRadius: 8, background: '#0f6b4b', color: 'white', fontWeight: 600, fontSize: 12, flexShrink: 0, border: 'none', cursor: 'pointer' } }, '📋 Copy'),
        ),
        h('div', { style: { fontSize: 11, color: '#8b978f', marginTop: 8 } }, '💡 Each customer gets a unique link with their phone number. You can also share portal links from individual customer profiles.'),
      ]),
      h('div', { style: { height: 16 } }),
      this.card([
        h('div', { style: { fontSize: 16, fontWeight: 700, marginBottom: 4 } }, 'Quick Links'),
        h('div', { className: 'ur', style: { fontSize: 12, color: '#7a7663', marginBottom: 12 } }, 'اہم لنکس'),
        ...[
          ['Aqsat App (Main)', 'اقساط ایپ', 'https://aqsaat.vercel.app', '📱'],
          ['Udhar Book Portal', 'ادھار بک', 'https://udharbook-wheat.vercel.app', '📒'],
          ['Customer Portal', 'کسٹمر پورٹل', (typeof window !== 'undefined' ? window.location.origin : '') + '/portal', '👤'],
        ].map(([label, ur, url, icon]) =>
          h('div', { key: label, style: { display: 'flex', alignItems: 'center', gap: 10, padding: '12px 0', borderTop: '1px solid #f2eee2' } },
            h('div', { style: { fontSize: 20, width: 36, textAlign: 'center', flexShrink: 0 } }, icon),
            h('div', { style: { flex: 1, minWidth: 0 } },
              h('div', { style: { fontWeight: 600, fontSize: 14 } }, label),
              h('div', { className: 'ur', style: { fontSize: 11, color: '#7a7663' } }, ur),
              h('div', { style: { fontSize: 11, color: '#8b978f', fontFamily: 'monospace', wordBreak: 'break-all', marginTop: 2 } }, url),
            ),
            h('div', { style: { display: 'flex', gap: 6, flexShrink: 0 } },
              h('button', { type: 'button', onClick: () => { if (navigator.clipboard) navigator.clipboard.writeText(url).then(() => alert('Link copied!\nلنک کاپی ہو گیا')); else prompt('Copy:', url); }, style: { padding: '6px 10px', borderRadius: 8, background: '#f4f1e6', color: '#3a4a3f', fontWeight: 600, fontSize: 11, border: 'none', cursor: 'pointer' } }, '📋'),
              h('a', { href: url, target: '_blank', rel: 'noopener', style: { padding: '6px 10px', borderRadius: 8, background: '#eaf5ee', color: '#0f6b4b', fontWeight: 600, fontSize: 11, border: 'none', cursor: 'pointer', textDecoration: 'none', display: 'inline-flex', alignItems: 'center' } }, '↗'),
            ),
          ),
        ),
      ]),
      h('div', { style: { height: 16 } }),
      this.card([
        h('div', { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 } },
          h('div', { style: { fontSize: 16, fontWeight: 700 } }, 'Appearance & Security'),
          h('div', { style: { display: 'flex', alignItems: 'center', gap: 5 } },
            h('div', { style: { width: 7, height: 7, borderRadius: '50%', background: this.state.syncStatus === 'synced' ? '#0f6b4b' : this.state.syncStatus === 'syncing' || this.state.syncStatus === 'loading' ? '#a26a10' : '#a4362b' } }),
            h('span', { style: { fontSize: 11, color: '#7a7663', fontWeight: 600 } }, this.state.syncStatus === 'synced' ? '☁ Synced' : this.state.syncStatus === 'syncing' ? '☁ Syncing…' : this.state.syncStatus === 'loading' ? '☁ Loading…' : (this._pendingSync ? '☁ Offline — saved on device' : '☁ Offline')),
          ),
        ),
        this.state.syncStatus === 'error' ? h('div', { style: { background: '#fdecea', border: '1px solid #f5cac2', borderRadius: 8, padding: '10px 12px', fontSize: 11, color: '#a4362b', marginBottom: 12 } },
          h('div', { style: { fontWeight: 700, marginBottom: 4 } }, '⚠ Sync error — changes are saved on this device and will upload when the connection is back.'),
          h('div', null, 'If this keeps showing, check the internet connection and reload the app. Your changes stay on this device until they upload.'),
        ) : null,
        row('Dark mode', 'ڈارک موڈ', h('button', { onClick: this.toggleDark, style: { padding: '8px 16px', borderRadius: 8, background: this.state.darkMode ? '#1a2b1f' : '#f4f1e6', color: this.state.darkMode ? '#eaf5ee' : '#3a4a3f', fontWeight: 600, fontSize: 13, border: 'none', cursor: 'pointer' } }, this.state.darkMode ? '🌙 Dark On' : '☀️ Dark Off')),
        row('App PIN', 'ایپ PIN', h('div', { style: { display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' } },
          this.state.savedPin ? h('span', { className: 'mono', style: { fontSize: 13, color: '#0f6b4b', fontWeight: 700 } }, '•'.repeat(this.state.savedPin.length)) : null,
          h('input', { type: 'password', inputMode: 'numeric', autoComplete: 'off', maxLength: 6, placeholder: this.state.savedPin ? 'New PIN' : '4–6 digit PIN', value: this.state.newPinDraft || '', onChange: e => this.setState({ newPinDraft: e.target.value.replace(/\D/g, '').slice(0, 6) }), style: { width: 110, border: '1px solid #ece8dc', borderRadius: 8, padding: '6px 10px', fontSize: 13 } }),
          h('button', { onClick: () => { const v = this.state.newPinDraft || ''; if (v.length < 4) { alert('PIN must be 4–6 digits / PIN چار سے چھ ہندسوں کا ہو'); return; } this.setPin(v); this.setState({ newPinDraft: '' }); alert('PIN changed / PIN تبدیل ہو گیا'); }, style: { padding: '6px 12px', borderRadius: 8, background: '#0f6b4b', color: '#fff', fontWeight: 600, fontSize: 12, border: 'none', cursor: 'pointer' } }, this.state.savedPin ? 'Change PIN' : 'Set PIN'),
        )),
        row('Reset PIN (6-digit)', 'ری سیٹ PIN', h('div', { style: { display: 'flex', gap: 8, alignItems: 'center' } },
          st.resetPin
            ? h(React.Fragment, {},
              h('span', { className: 'mono', style: { fontSize: 13, color: '#0f6b4b', fontWeight: 700 } }, '••••••'),
              h('button', { onClick: () => setS('resetPin', ''), style: { padding: '6px 12px', borderRadius: 8, background: '#fdecea', color: '#a4362b', fontWeight: 600, fontSize: 12, border: 'none', cursor: 'pointer' } }, '✕ Remove'),
            )
            : h('input', { type: 'number', maxLength: 6, placeholder: '6-digit PIN', onBlur: e => { if (e.target.value.length === 6) setS('resetPin', e.target.value); else if (e.target.value.length > 0) alert('Reset PIN must be exactly 6 digits\nری سیٹ PIN بالکل 6 ہندسے ہونا چاہیے'); }, style: { width: 120, border: '1px solid #ece8dc', borderRadius: 8, padding: '6px 10px', fontSize: 13, fontFamily: 'monospace', outline: 'none' } }),
        )),
      ]),
      h('div', { style: { height: 16 } }),
      h('div', { style: { height: 16 } }),
      this.card([
        h('div', { style: { fontSize: 16, fontWeight: 700, marginBottom: 8 } }, 'Data & Backup'),
        h('div', { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '14px 0', borderTop: '1px solid #f2eee2', gap: 12 } },
          h('div', {},
            h('div', { style: { fontWeight: 600, fontSize: 14 } }, 'Export backup'),
            h('div', { className: 'ur', style: { fontSize: 12, color: '#7a7663', marginTop: 2 } }, 'ڈیٹا محفوظ کریں'),
            h('div', { style: { fontSize: 12, color: '#7a7663', marginTop: 2 } }, 'Download all data as a JSON file.'),
          ),
          h('button', { onClick: this.exportBackup, style: { padding: '10px 16px', borderRadius: 10, background: '#eaf5ee', color: '#0f6b4b', fontWeight: 700, fontSize: 13, flexShrink: 0 } }, '⬇ Export'),
        ),
        h('div', { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '14px 0', borderTop: '1px solid #f2eee2', gap: 12 } },
          h('div', {},
            h('div', { style: { fontWeight: 600, fontSize: 14 } }, 'Import backup'),
            h('div', { className: 'ur', style: { fontSize: 12, color: '#7a7663', marginTop: 2 } }, 'ڈیٹا بحال کریں'),
            h('div', { style: { fontSize: 12, color: '#7a7663', marginTop: 2 } }, 'Restore from a previously exported file.'),
          ),
          h('label', { style: { padding: '10px 16px', borderRadius: 10, background: '#f4f1e6', color: '#3a4a3f', fontWeight: 700, fontSize: 13, cursor: 'pointer', flexShrink: 0 } },
            '⬆ Import',
            h('input', { type: 'file', accept: '.json', style: { display: 'none' }, onChange: e => { this.importBackup(e.target.files[0]); e.target.value = ''; } }),
          ),
        ),
      ]),
      h('div', { style: { height: 16 } }),
      this.card([
        h('div', { style: { fontSize: 16, fontWeight: 700, marginBottom: 8 } }, 'Account'),
        row('Signed in as', 'لاگ ان', h('div', { style: { display: 'flex', gap: 8, alignItems: 'center' } },
          h('span', { style: { fontSize: 13 } }, (this.state.authUser && this.state.authUser.email) || 'Offline session'),
          h('button', { onClick: this.signOut, style: { padding: '6px 12px', borderRadius: 8, background: '#f4f1e6', color: '#3a4a3f', fontWeight: 600, fontSize: 12, border: 'none', cursor: 'pointer' } }, 'Sign out'),
        )),
      ]),
      h('div', { style: { height: 16 } }),
      this.card([
        h('div', { style: { fontSize: 16, fontWeight: 700, color: '#a4362b', marginBottom: 8 } }, 'Danger Zone'),
        h('div', { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 } },
          h('div', {},
            h('div', { style: { fontWeight: 600, fontSize: 14 } }, 'Reset all data'),
            h('div', { style: { fontSize: 12, color: '#7a7663', marginTop: 2 } }, 'Permanently deletes all customers, products, and plans.'),
          ),
          h('button', { onClick: this.resetAllData, style: { padding: '10px 16px', borderRadius: 10, background: '#fdecea', color: '#a4362b', fontWeight: 700, fontSize: 13, border: '1px solid #f5cac2', cursor: 'pointer', flexShrink: 0 } }, '🗑 Reset all data'),
        ),
      ], { border: '1px solid #f5cac2' }),
    );
  }

  openLedgerModal = (editId) => {
    const accs = this.getAccounts();
    if (editId) {
      const le = this.activeLedger().find(x => x.id === editId);
      if (!le) return;
      this.setState({ ledgerModal: { open: true, type: le.type, amount: String(le.amount), accountId: le.accountId, category: le.category, note: le.note || '', date: le.date, editId } });
    } else {
      this.setState({ ledgerModal: { open: true, type: 'expense', amount: '', accountId: accs.length > 0 ? accs[0].id : '', category: '', note: '', date: this.todayStr(), editId: null } });
    }
  };
  closeLedgerModal = () => this.setState({ ledgerModal: { ...this.state.ledgerModal, open: false } });
  submitLedgerEntry = () => {
    const m = this.state.ledgerModal;
    const amount = parseFloat(m.amount);
    if (!amount || amount <= 0) { alert('Enter a valid amount / درست رقم درج کریں'); return; }
    if (!m.category || m.category === '__add__') { alert('Select a category / زمرہ منتخب کریں'); return; }
    if (!m.accountId) { alert('Select an account / اکاؤنٹ منتخب کریں'); return; }
    const ledger = [...(this.state.ledger || [])];
    if (m.editId) {
      const idx = ledger.findIndex(x => x.id === m.editId);
      if (idx >= 0) ledger[idx] = { ...ledger[idx], type: m.type, amount, accountId: m.accountId, category: m.category, note: m.note, date: m.date };
    } else {
      ledger.unshift({ id: 'le_' + Date.now().toString(36), type: m.type, amount, accountId: m.accountId, category: m.category, note: m.note, date: m.date });
    }
    this.setState({ ledger, ledgerModal: { ...m, open: false } });
  };
  deleteLedgerEntry = (id) => {
    if (!confirm('Delete this entry?\nیہ اندراج حذف کریں؟')) return;
    const ledger = (this.state.ledger || []).map(le => le.id === id ? { ...le, _deleted: true } : le);
    this.setState({ ledger });
  };

  _buildTxList() {
    const tx = [];
    this.activePlans().forEach(pl => {
      const c = (this.state.customers || []).find(x => x.id === pl.customerId);
      const p = (this.state.products || []).find(x => x.id === pl.productId);
      (pl.schedule || []).forEach(s => {
        if (s.paid) tx.push({ source: 'plan', accountId: s.accountId || pl.accountId || null, amount: s.amountPaid || s.amount, date: s.paidDate, customer: c, product: p, plan: pl, installment: s });
      });
    });
    this.activeLedger().forEach(le => {
      if (le.udpiRef || le.category === 'Udhar' || le.category === 'Udhar Return') return;
      tx.push({ source: 'ledger', accountId: le.accountId, amount: le.amount, date: le.date, ledgerEntry: le });
    });
    this.activeUdpiEntries().forEach(u => {
      tx.push({ source: 'udpi', accountId: u.accountId, amount: u.amount, date: u.date, udpiEntry: u });
    });
    tx.sort((a, b) => (b.date || '').localeCompare(a.date || ''));
    return tx;
  }

  _idTime(id) {
    if (!id) return '';
    const part = id.replace(/^[a-z]+_/, '');
    const ms = parseInt(part, 36);
    if (!isFinite(ms) || ms < 1e12) return '';
    const d = new Date(ms);
    return d.toLocaleTimeString('en-PK', { hour: '2-digit', minute: '2-digit', hour12: true });
  }

  _idTime24(id) {
    if (!id) return '';
    const part = id.replace(/^[a-z]+_/, '');
    const ms = parseInt(part, 36);
    if (!isFinite(ms) || ms < 1e12) return '';
    const d = new Date(ms);
    return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
  }

  _entryTime(u) {
    if (!u) return '';
    if (u.time) {
      const parts = String(u.time).split(':');
      if (parts.length >= 2) {
        const hour = parseInt(parts[0], 10);
        const mins = parts[1].slice(0, 2);
        if (!isNaN(hour)) {
          const ampm = hour >= 12 ? 'PM' : 'AM';
          const h12 = hour % 12 || 12;
          return String(h12).padStart(2, '0') + ':' + mins + ' ' + ampm;
        }
      }
      return u.time;
    }
    return this._idTime(u.id);
  }

  _renderTxList(txList, accs, showAccount) {
    const h = this.h;
    if (txList.length === 0) return [h('div', { key: 'empty', style: { padding: '14px 0', color: '#7a7663', fontSize: 13 } }, 'No transactions recorded yet.')];
    const catMap = this.categoryEmojiMap();
    return txList.map((tx, i) => {
      const acc = accs.find(a => a.id === tx.accountId);
      if (tx.source === 'ledger') {
        const le = tx.ledgerEntry;
        const isInc = le.type === 'income';
        const catEmoji = catMap[le.category] || '💡';
        return h('div', { key: 'le-' + i, style: { display: 'flex', alignItems: 'center', gap: 10, padding: '8px 0', borderTop: i === 0 ? 'none' : '1px solid #f2eee2' } },
          h('div', { style: { fontSize: 16, width: 32, textAlign: 'center', flexShrink: 0 } }, catEmoji),
          h('div', { style: { flex: 1, minWidth: 0 } },
            h('div', { style: { fontWeight: 600, fontSize: 13, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' } }, le.category),
            h('div', { style: { fontSize: 11, color: '#7a7663', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' } },
              (le.note || (isInc ? 'Income' : 'Expense')) + (showAccount && acc ? ' · ' + acc.name : ''),
            ),
          ),
          h('div', { style: { textAlign: 'right', flexShrink: 0 } },
            h('div', { className: 'mono', style: { fontWeight: 700, fontSize: 13, color: isInc ? '#0f6b4b' : '#b91c1c' } }, (isInc ? '+ ' : '- ') + this.fmtPKR(le.amount)),
            h('div', { style: { fontSize: 10, color: '#7a7663' } }, this.fmtDate(le.date) + (this._idTime(le.id) ? ' · ' + this._idTime(le.id) : '')),
          ),
        );
      }
      if (tx.source === 'udpi') {
        const u = tx.udpiEntry;
        const isLent = u.direction === 'lent';
        return h('div', { key: 'ud-' + i, style: { display: 'flex', alignItems: 'center', gap: 10, padding: '8px 0', borderTop: i === 0 ? 'none' : '1px solid #f2eee2' } },
          h('div', { style: { fontSize: 16, width: 32, textAlign: 'center', flexShrink: 0 } }, isLent ? '💸' : '📥'),
          h('div', { style: { flex: 1, minWidth: 0 } },
            h('div', { style: { fontWeight: 600, fontSize: 13, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' } }, u.person),
            h('div', { style: { fontSize: 11, color: '#7a7663', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' } },
              (isLent ? 'Lent / اُدھار دیا' : 'Borrowed / اُدھار لیا') + (u.returned ? ' ✅' : '') + (showAccount && acc ? ' · ' + acc.name : ''),
            ),
          ),
          h('div', { style: { textAlign: 'right', flexShrink: 0 } },
            h('div', { className: 'mono', style: { fontWeight: 700, fontSize: 13, color: isLent ? '#b91c1c' : '#3b82f6' } }, (isLent ? '- ' : '+ ') + this.fmtPKR(u.amount)),
            h('div', { style: { fontSize: 10, color: '#7a7663' } }, this.fmtDate(u.date) + (this._entryTime(u) ? ' · ' + this._entryTime(u) : '')),
          ),
        );
      }
      return h('div', { key: 'pl-' + i, style: { display: 'flex', alignItems: 'center', gap: 10, padding: '8px 0', borderTop: i === 0 ? 'none' : '1px solid #f2eee2' } },
        h('div', { style: { fontSize: 16, width: 32, textAlign: 'center', flexShrink: 0 } }, acc ? acc.emoji : '💰'),
        h('div', { style: { flex: 1, minWidth: 0 } },
          h('div', { style: { fontWeight: 600, fontSize: 13, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' } }, tx.customer ? tx.customer.name : 'Unknown'),
          h('div', { style: { fontSize: 11, color: '#7a7663', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' } },
            (tx.product ? tx.product.name : '') + ' · #' + tx.installment.n + '/' + tx.plan.months + (showAccount && acc ? ' · ' + acc.name : ''),
          ),
        ),
        h('div', { style: { textAlign: 'right', flexShrink: 0 } },
          h('div', { className: 'mono', style: { fontWeight: 700, fontSize: 13, color: '#0f6b4b' } }, '+ ' + this.fmtPKR(tx.amount)),
          h('div', { style: { fontSize: 10, color: '#7a7663' } }, this.fmtDate(tx.date) + (this._idTime(tx.installment && tx.installment.id || tx.plan.id) ? ' · ' + this._idTime(tx.installment && tx.installment.id || tx.plan.id) : '')),
        ),
      );
    });
  }

  renderLedger() {
    const h = this.h;
    const accs = this.getAccounts();
    const entries = this.activeLedger();
    const filter = this.state.ledgerFilter;
    const monthFilter = this.state.ledgerMonthFilter;
    const search = (this.state.ledgerSearch || '').toLowerCase();
    // The month chips pick which month the cards, categories and their pop-ups show.
    const curMonth = monthFilter || this.todayStr().slice(0, 7);
    const monthName = monthFilter ? new Date(monthFilter + '-01').toLocaleDateString('en-PK', { month: 'short', year: 'numeric' }) : 'This Month';
    const monthUr = monthFilter ? monthName : 'اس ماہ';

    const filtered = entries.filter(le => {
      if (filter !== 'all' && le.type !== filter) return false;
      if (monthFilter && !le.date.startsWith(monthFilter)) return false;
      if (search && !(le.category || '').toLowerCase().includes(search) && !(le.note || '').toLowerCase().includes(search)) return false;
      return true;
    }).sort((a, b) => (b.date || '').localeCompare(a.date || ''));

    const totals = (list) => {
      let inc = 0, exp = 0;
      list.forEach(le => { if (le.type === 'income') inc += le.amount; else exp += le.amount; });
      return { inc, exp, net: inc - exp };
    };
    const noUdharEntries = entries.filter(le => !le.udpiRef && le.category !== 'Udhar' && le.category !== 'Udhar Return' && !this._isPlanLedgerEntry(le));
    const allTime = totals(noUdharEntries);
    const thisMonth = totals(noUdharEntries.filter(le => le.date.startsWith(curMonth)));
    // The three summary cards all read this month, so Net equals income minus
    // expenses. Net used to be all-time here, which never reconciled.
    const sum = thisMonth;
    const catScope = this.state.catScope === 'all' ? 'all' : 'month';

    const catMap = this.categoryEmojiMap();

    // Category totals answer "this month vs everything", so they use their own
    // scope rather than the month chips that filter the transaction list.
    const catSource = entries.filter(le => {
      if (this._isPlanLedgerEntry(le) || le.category === 'Udhar' || le.category === 'Udhar Return') return false;
      if (filter !== 'all' && le.type !== filter) return false;
      if (search && !(le.category || '').toLowerCase().includes(search) && !(le.note || '').toLowerCase().includes(search)) return false;
      if (catScope === 'month' && !le.date.startsWith(curMonth)) return false;
      return true;
    });
    const catBreakdown = {};
    catSource.forEach(le => {
      if (!catBreakdown[le.category]) catBreakdown[le.category] = { inc: 0, exp: 0 };
      if (le.type === 'income') catBreakdown[le.category].inc += le.amount;
      else catBreakdown[le.category].exp += le.amount;
    });
    const catList = Object.entries(catBreakdown).sort((a, b) => (b[1].inc + b[1].exp) - (a[1].inc + a[1].exp));
    const maxCatAmt = catList.length > 0 ? catList[0][1].inc + catList[0][1].exp : 1;

    const months = [...new Set(entries.map(le => le.date.slice(0, 7)))].sort().reverse();

    const scopeBtn = (label, ur, val) => h('button', { key: val, onClick: () => this.setState({ catScope: val }), style: { padding: '4px 12px', borderRadius: 7, fontSize: 11, fontWeight: 700, background: catScope === val ? '#0f6b4b' : '#f4f1e6', color: catScope === val ? 'white' : '#3a4a3f', border: '1px solid ' + (catScope === val ? '#0f6b4b' : '#ece8dc') } },
      h('span', {}, label),
      h('span', { className: 'ur', style: { fontSize: 10, opacity: 0.85, marginRight: 3 } }, ' ' + ur),
    );
    const filterBtn = (label, val) => h('button', { key: val, onClick: () => this.setState({ ledgerFilter: val }), style: { padding: '6px 14px', borderRadius: 8, fontSize: 12, fontWeight: 600, background: filter === val ? '#0f6b4b' : '#f4f1e6', color: filter === val ? 'white' : '#3a4a3f', border: filter === val ? '1px solid #0f6b4b' : '1px solid #ece8dc' } }, label);

    // Quick-add chips: top 6 most-used categories (excluding plan-related ones)
    const catCount = {};
    entries.filter(le => !this._isPlanLedgerEntry(le) && le.category !== 'Udhar' && le.category !== 'Udhar Return').forEach(le => { const k = le.type + '|' + le.category; catCount[k] = (catCount[k] || 0) + 1; });
    const topChips = Object.entries(catCount).sort((a, b) => b[1] - a[1]).slice(0, 6);

    // Recurring entries
    const recurring = this.getRecurring();

    // Udhar (lent/borrowed)
    const udpiList = this.activeUdpiEntries();
    const lentOut = udpiList.filter(u => u.direction === 'lent' && !u.returned);
    const borrowed = udpiList.filter(u => u.direction === 'borrowed' && !u.returned);
    const lentTotal = lentOut.reduce((s, u) => s + u.amount, 0);
    const borrowedTotal = borrowed.reduce((s, u) => s + u.amount, 0);

    const ls = this.state.ledgerSection || 'expenses';
    const secTab = (label, ur, val, icon) => h('button', { onClick: () => this.setState({ ledgerSection: val }), style: { flex: 1, padding: '10px 6px', borderRadius: 10, fontSize: 12, fontWeight: 700, background: ls === val ? '#0f6b4b' : '#fdfcf8', color: ls === val ? 'white' : '#3a4a3f', border: '1px solid ' + (ls === val ? '#0f6b4b' : '#ece8dc'), textAlign: 'center' } },
      h('div', {}, icon + ' ' + label),
      h('div', { className: 'ur', style: { fontSize: 9, marginTop: 1, opacity: 0.8 } }, ur),
    );

    const expEntries = filtered.filter(le => !le.udpiRef && le.category !== 'Udhar' && le.category !== 'Udhar Return' && !this._isPlanLedgerEntry(le));
    const planEntries = filtered.filter(le => this._isPlanLedgerEntry(le));

    const allPlans = this.activePlans();
    const activePlansList = allPlans.filter(p => p.status === 'active');
    const completedPlansList = allPlans.filter(p => p.status === 'completed');
    const recentPayments = [];
    allPlans.forEach(pl => {
      const c = (this.state.customers || []).find(x => x.id === pl.customerId);
      const p = (this.state.products || []).find(x => x.id === pl.productId);
      (pl.schedule || []).forEach(s => {
        if (s.paid) recentPayments.push({ plan: pl, installment: s, customer: c, product: p });
      });
    });
    recentPayments.sort((a, b) => (b.installment.paidDate || '').localeCompare(a.installment.paidDate || ''));
    const totalCollected = recentPayments.reduce((s, rp) => s + (rp.installment.amountPaid || rp.installment.amount), 0);
    const totalPending = allPlans.reduce((s, pl) => s + (pl.schedule || []).filter(si => !si.paid).reduce((ss, si) => ss + si.amount, 0), 0);

    // ── Ledger Detail / History Modal ───────────────────────────────────────
    const ledgerModalData = this.state.ledgerDetailModal;
    const closeLedgerDetailModal = () => this.setState({ ledgerDetailModal: null });

    const ledgerDetailModalEl = ledgerModalData ? (() => {
      const { type, category } = ledgerModalData;
      const modalScope = ledgerModalData.scope || catScope;

      let modalTitle = '';
      let modalTitleUr = '';
      let modalColor = '#0f6b4b';
      let modalBg = '#f0fdf4';
      let list = [];

      if (type === 'category') {
        modalTitle = (catMap[category] || '💡') + ' ' + category;
        modalTitleUr = 'اخراجات کی تفصیل';
        modalColor = '#3a4a3f';
        modalBg = '#f4f1e6';

        list = noUdharEntries.filter(le => {
          if (le.category !== category) return false;
          if (modalScope === 'month' && !le.date.startsWith(curMonth)) return false;
          return true;
        });
      } else if (type === 'this_month_expenses') {
        modalTitle = monthName + ' Expenses';
        modalTitleUr = 'اس ماہ کے اخراجات';
        modalColor = '#b91c1c';
        modalBg = '#fef2f2';

        list = noUdharEntries.filter(le => le.type === 'expense' && le.date.startsWith(curMonth));
      } else if (type === 'this_month_income') {
        modalTitle = monthName + ' Income';
        modalTitleUr = 'اس ماہ کی آمدنی';
        modalColor = '#0f6b4b';
        modalBg = '#f0fdf4';

        list = noUdharEntries.filter(le => le.type === 'income' && le.date.startsWith(curMonth));
      } else if (type === 'this_month_net') {
        modalTitle = monthName + ' Net Overview';
        modalTitleUr = 'اس ماہ کا مکمل حساب کتاب';
        modalColor = sum.net >= 0 ? '#0f6b4b' : '#b91c1c';
        modalBg = sum.net >= 0 ? '#f0fdf4' : '#fef2f2';

        list = noUdharEntries.filter(le => le.date.startsWith(curMonth));
      }

      list.sort((a, b) => (b.date || '').localeCompare(a.date || '') || String(b.id || '').localeCompare(String(a.id || '')));

      let totalInc = 0, totalExp = 0;
      list.forEach(le => {
        if (le.type === 'income') totalInc += le.amount;
        else totalExp += le.amount;
      });
      const netAmt = totalInc - totalExp;

      return h('div', {
        onClick: closeLedgerDetailModal,
        style: { position: 'fixed', inset: 0, background: 'rgba(20,32,27,.45)', zIndex: 9990, display: 'flex', alignItems: 'flex-end', animation: 'fadeIn .15s ease-out' }
      },
        h('div', {
          onClick: e => e.stopPropagation(),
          style: { width: '100%', maxWidth: 620, margin: '0 auto', background: '#fff', borderRadius: '20px 20px 0 0', padding: '0 0 28px', maxHeight: '85vh', display: 'flex', flexDirection: 'column', boxShadow: '0 -8px 40px rgba(0,0,0,.18)', overflow: 'hidden' }
        },
          // Handle
          h('div', { style: { display: 'flex', justifyContent: 'center', padding: '10px 0 2px' } },
            h('div', { style: { width: 40, height: 4, borderRadius: 2, background: '#d8ded9' } }),
          ),
          // Header
          h('div', { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 18px 12px', borderBottom: '1px solid #e6eae5' } },
            h('div', {},
              h('div', { style: { fontWeight: 800, fontSize: 16, color: modalColor } }, modalTitle),
              h('div', { className: 'ur', style: { fontSize: 12, color: '#7a7663', marginTop: 1 } }, modalTitleUr),
            ),
            h('div', { style: { display: 'flex', alignItems: 'center', gap: 8 } },
              h('span', { style: { fontSize: 12, fontWeight: 700, background: modalBg, color: modalColor, padding: '4px 10px', borderRadius: 10 } }, list.length + ' ' + (list.length === 1 ? 'entry' : 'entries')),
              h('button', { onClick: closeLedgerDetailModal, style: { background: 'none', border: 'none', fontSize: 20, color: '#7a7663', cursor: 'pointer', padding: '0 4px', lineHeight: 1 } }, '✕'),
            ),
          ),
          // Subheader controls (for category: month vs all toggle + quick add)
          type === 'category' ? h('div', { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 18px', background: '#fdfcf8', borderBottom: '1px solid #f2eee2', flexWrap: 'wrap', gap: 6 } },
            h('div', { style: { display: 'flex', gap: 4 } },
              h('button', {
                onClick: () => this.setState({ ledgerDetailModal: { ...ledgerModalData, scope: 'month' } }),
                style: { padding: '4px 10px', borderRadius: 6, fontSize: 11, fontWeight: 700, background: modalScope === 'month' ? '#0f6b4b' : '#f4f1e6', color: modalScope === 'month' ? 'white' : '#3a4a3f', border: '1px solid ' + (modalScope === 'month' ? '#0f6b4b' : '#ece8dc'), cursor: 'pointer' }
              }, 'This Month / اس ماہ'),
              h('button', {
                onClick: () => this.setState({ ledgerDetailModal: { ...ledgerModalData, scope: 'all' } }),
                style: { padding: '4px 10px', borderRadius: 6, fontSize: 11, fontWeight: 700, background: modalScope === 'all' ? '#0f6b4b' : '#f4f1e6', color: modalScope === 'all' ? 'white' : '#3a4a3f', border: '1px solid ' + (modalScope === 'all' ? '#0f6b4b' : '#ece8dc'), cursor: 'pointer' }
              }, 'All Time / مجموعی'),
            ),
            h('button', {
              onClick: () => {
                closeLedgerDetailModal();
                this.openLedgerModal();
                setTimeout(() => {
                  const m = this.state.ledgerModal;
                  this.setState({ ledgerModal: { ...m, category, type: totalExp >= totalInc ? 'expense' : 'income' } });
                }, 50);
              },
              style: { padding: '4px 10px', borderRadius: 6, fontSize: 11, fontWeight: 700, background: '#0f6b4b', color: 'white', border: 'none', cursor: 'pointer' }
            }, '＋ Add ' + category),
          ) : null,
          // Summary bar
          h('div', { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 18px', background: modalBg, borderBottom: '1px solid #e6eae5' } },
            h('div', { style: { fontSize: 12, fontWeight: 600, color: modalColor } },
              type === 'category'
                ? (modalScope === 'month' ? 'This Month Total' : 'All Time Total')
                : (type === 'this_month_expenses' ? 'Total Expenses This Month' : (type === 'this_month_income' ? 'Total Income This Month' : 'Net Balance This Month'))
            ),
            h('div', { className: 'mono', style: { fontSize: 16, fontWeight: 800, color: modalColor } },
              type === 'this_month_expenses'
                ? '- ' + this.fmtPKR(totalExp)
                : (type === 'this_month_income'
                  ? '+ ' + this.fmtPKR(totalInc)
                  : (type === 'category'
                    ? ((totalExp > 0 ? '- ' + this.fmtPKR(totalExp) : '') + (totalExp > 0 && totalInc > 0 ? ' · ' : '') + (totalInc > 0 ? '+ ' + this.fmtPKR(totalInc) : (totalExp === 0 ? this.fmtPKR(0) : '')))
                    : ((netAmt >= 0 ? '+ ' : '- ') + this.fmtPKR(Math.abs(netAmt)))
                  )
                )
            ),
          ),
          // Scrollable List
          h('div', { style: { overflowY: 'auto', flex: 1, padding: '6px 18px' } },
            list.length === 0
              ? h('div', { style: { padding: '36px 0', textAlign: 'center', color: '#7a7663' } },
                h('div', { style: { fontSize: 24, marginBottom: 6 } }, '📋'),
                h('div', { style: { fontSize: 14, fontWeight: 600 } }, 'No entries found'),
                h('div', { className: 'ur', style: { fontSize: 12, marginTop: 2 } }, 'کوئی اندراج نہیں ملا'),
              )
              : list.map((le, i) => {
                const acc = accs.find(a => a.id === le.accountId);
                const isInc = le.type === 'income';
                return h('div', {
                  key: le.id,
                  style: { display: 'flex', alignItems: 'center', gap: 10, padding: '10px 0', borderTop: i === 0 ? 'none' : '1px solid #f2eee2' }
                },
                  h('div', { style: { fontSize: 16, width: 32, textAlign: 'center', flexShrink: 0 } }, catMap[le.category] || '💡'),
                  h('div', { style: { flex: 1, minWidth: 0 } },
                    h('div', { style: { fontWeight: 600, fontSize: 13, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' } },
                      type === 'category' ? (le.note || le.category) : le.category
                    ),
                    h('div', { style: { fontSize: 11, color: '#7a7663', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' } },
                      (type !== 'category' && le.note ? le.note + ' · ' : '') +
                      (acc ? acc.emoji + ' ' + acc.name + ' · ' : '') +
                      this.fmtDate(le.date) + (this._idTime(le.id) ? ' ' + this._idTime(le.id) : '')
                    ),
                  ),
                  h('div', { style: { textAlign: 'right', flexShrink: 0 } },
                    h('div', { className: 'mono', style: { fontWeight: 700, fontSize: 13, color: isInc ? '#0f6b4b' : '#b91c1c' } }, (isInc ? '+ ' : '- ') + this.fmtPKR(le.amount)),
                  ),
                  h('div', { style: { display: 'flex', gap: 4, flexShrink: 0, marginLeft: 4 } },
                    h('button', {
                      onClick: e => {
                        e.stopPropagation();
                        closeLedgerDetailModal();
                        this.openLedgerModal(le.id);
                      },
                      title: 'Edit / ترمیم',
                      style: { padding: '4px 8px', borderRadius: 6, background: '#f4f1e6', fontSize: 11, fontWeight: 600, border: 'none', cursor: 'pointer' }
                    }, '✏'),
                    h('button', {
                      onClick: e => {
                        e.stopPropagation();
                        this.deleteLedgerEntry(le.id);
                      },
                      title: 'Delete / حذف',
                      style: { padding: '4px 8px', borderRadius: 6, background: '#fef2f2', color: '#b91c1c', fontSize: 11, fontWeight: 600, border: 'none', cursor: 'pointer' }
                    }, '✕'),
                  ),
                );
              })
          ),
        )
      );
    })() : null;

    return h('div', { className: 'screen', style: { maxWidth: 800 } },
      ledgerDetailModalEl,
      h('div', { style: { display: 'flex', gap: 4, marginBottom: 14 } },
        secTab('Expenses', 'اخراجات', 'expenses', '💰'),
        secTab('Plans', 'قسطیں', 'plans', '📋'),
        secTab('Udhar', 'ادھار', 'udhar', '🤝'),
      ),
      ...(ls === 'expenses' ? [
      h('div', { style: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(150px,1fr))', gap: 10, marginBottom: 14 } },
        this.card([
          h('div', { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' } },
            h('div', { style: { fontSize: 10, fontWeight: 700, color: '#7a7663', textTransform: 'uppercase', letterSpacing: '0.05em' } }, monthName + ' Income'),
            h('div', { style: { fontSize: 10, color: '#0f6b4b', fontWeight: 700 } }, 'View ›')
          ),
          h('div', { className: 'ur', style: { fontSize: 11, color: '#7a7663' } }, monthUr + ' آمدنی'),
          h('div', { className: 'mono', style: { fontSize: 20, fontWeight: 800, color: '#0f6b4b', marginTop: 4 } }, this.fmtPKR(sum.inc)),
        ], { onClick: () => this.setState({ ledgerDetailModal: { type: 'this_month_income' } }), cursor: 'pointer' }),
        this.card([
          h('div', { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' } },
            h('div', { style: { fontSize: 10, fontWeight: 700, color: '#7a7663', textTransform: 'uppercase', letterSpacing: '0.05em' } }, monthName + ' Expenses'),
            h('div', { style: { fontSize: 10, color: '#b91c1c', fontWeight: 700 } }, 'View ›')
          ),
          h('div', { className: 'ur', style: { fontSize: 11, color: '#7a7663' } }, monthUr + ' اخراجات'),
          h('div', { className: 'mono', style: { fontSize: 20, fontWeight: 800, color: '#b91c1c', marginTop: 4 } }, this.fmtPKR(sum.exp)),
        ], { onClick: () => this.setState({ ledgerDetailModal: { type: 'this_month_expenses' } }), cursor: 'pointer' }),
        this.card([
          h('div', { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' } },
            h('div', { style: { fontSize: 10, fontWeight: 700, color: '#7a7663', textTransform: 'uppercase', letterSpacing: '0.05em' } }, monthName + ' Net'),
            h('div', { style: { fontSize: 10, color: sum.net >= 0 ? '#0f6b4b' : '#b91c1c', fontWeight: 700 } }, 'View ›')
          ),
          h('div', { className: 'ur', style: { fontSize: 11, color: '#7a7663' } }, monthUr + ' خالص'),
          h('div', { className: 'mono', style: { fontSize: 20, fontWeight: 800, color: sum.net >= 0 ? '#0f6b4b' : '#b91c1c', marginTop: 4 } }, (sum.net >= 0 ? '+' : '-') + ' ' + this.fmtPKR(Math.abs(sum.net))),
        ], { onClick: () => this.setState({ ledgerDetailModal: { type: 'this_month_net' } }), cursor: 'pointer' }),
      ),
      // Quick-add chips
      topChips.length > 0 ? h('div', { style: { marginBottom: 12 } },
        h('div', { style: { fontSize: 10, fontWeight: 700, color: '#7a7663', marginBottom: 6, textTransform: 'uppercase', letterSpacing: '0.05em' } }, 'Quick Add'),
        h('div', { style: { display: 'flex', gap: 6, flexWrap: 'wrap' } },
          ...topChips.map(([k]) => {
            const [type, cat] = k.split('|');
            return h('button', { key: k, onClick: () => { this.openLedgerModal(); setTimeout(() => { const m = this.state.ledgerModal; this.setState({ ledgerModal: { ...m, type, category: cat } }); }, 50); }, style: { padding: '6px 12px', borderRadius: 8, fontSize: 12, fontWeight: 600, background: type === 'income' ? '#eaf5ee' : '#fef2f2', color: type === 'income' ? '#0f6b4b' : '#b91c1c', border: '1px solid ' + (type === 'income' ? '#c8e6d0' : '#f5cac2'), cursor: 'pointer' } }, (catMap[cat] || '💡') + ' ' + cat);
          }),
        ),
      ) : null,
      // Action buttons
      h('div', { style: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12, flexWrap: 'wrap', gap: 8 } },
        h('div', { style: { display: 'flex', gap: 6, flexWrap: 'wrap' } },
          h('button', { onClick: () => this.openLedgerModal(), style: { padding: '10px 16px', borderRadius: 10, background: '#0f6b4b', color: 'white', fontWeight: 700, fontSize: 13 } }, '＋ Entry'),
          h('button', { onClick: () => this.openUdpiModal(), style: { padding: '10px 16px', borderRadius: 10, background: '#3b82f6', color: 'white', fontWeight: 700, fontSize: 13 } }, '💸 Udhar'),
          h('button', { onClick: () => this.openRecurringModal(), style: { padding: '10px 16px', borderRadius: 10, background: '#f4f1e6', color: '#3a4a3f', fontWeight: 700, fontSize: 13, border: '1px solid #ece8dc' } }, '🔄 Recurring'),
        ),
        h('div', { style: { display: 'flex', gap: 4 } }, filterBtn('All', 'all'), filterBtn('Income', 'income'), filterBtn('Expense', 'expense')),
      ),
      // Search
      h('div', { style: { marginBottom: 12 } },
        h('input', { type: 'text', placeholder: 'Search entries... / تلاش کریں', value: this.state.ledgerSearch, onChange: e => this.setState({ ledgerSearch: e.target.value }), style: { width: '100%', padding: '8px 12px', border: '1px solid #ece8dc', borderRadius: 10, fontSize: 13, background: '#fdfcf8', outline: 'none' } }),
      ),
      months.length > 1 ? h('div', { style: { display: 'flex', gap: 4, marginBottom: 12, flexWrap: 'wrap' } },
        h('button', { onClick: () => this.setState({ ledgerMonthFilter: '' }), style: { padding: '5px 12px', borderRadius: 6, fontSize: 11, fontWeight: 600, background: !monthFilter ? '#0f6b4b' : '#f4f1e6', color: !monthFilter ? 'white' : '#7a7663', border: '1px solid ' + (!monthFilter ? '#0f6b4b' : '#ece8dc') } }, 'All'),
        ...months.map(m => h('button', { key: m, onClick: () => this.setState({ ledgerMonthFilter: m }), style: { padding: '5px 12px', borderRadius: 6, fontSize: 11, fontWeight: 600, background: monthFilter === m ? '#0f6b4b' : '#f4f1e6', color: monthFilter === m ? 'white' : '#7a7663', border: '1px solid ' + (monthFilter === m ? '#0f6b4b' : '#ece8dc') } }, new Date(m + '-01').toLocaleDateString('en-PK', { month: 'short', year: 'numeric' }))),
      ) : null,
      // Recurring entries section
      recurring.length > 0 ? this.card([
        this.sectionHeader('Recurring / بار بار', '', h('span', { style: { fontSize: 12, color: '#7a7663' } }, recurring.length + ' entries')),
        ...recurring.map((r, i) => {
          const acc = accs.find(a => a.id === r.accountId);
          return h('div', { key: r.id, style: { display: 'flex', alignItems: 'center', gap: 10, padding: '8px 0', borderTop: i === 0 ? 'none' : '1px solid #f2eee2' } },
            h('div', { style: { fontSize: 16, width: 32, textAlign: 'center', flexShrink: 0 } }, catMap[r.category] || '🔄'),
            h('div', { style: { flex: 1, minWidth: 0 } },
              h('div', { style: { fontWeight: 600, fontSize: 13 } }, r.category + (r.note ? ' · ' + r.note : '')),
              h('div', { style: { fontSize: 11, color: '#7a7663' } }, 'Day ' + r.day + ' every month' + (acc ? ' · ' + acc.name : '')),
            ),
            h('div', { className: 'mono', style: { fontWeight: 700, fontSize: 13, color: r.type === 'income' ? '#0f6b4b' : '#b91c1c', flexShrink: 0 } }, (r.type === 'income' ? '+' : '-') + this.fmtPKR(r.amount)),
            h('div', { style: { display: 'flex', gap: 4, flexShrink: 0 } },
              h('button', { onClick: () => this.openRecurringModal(r.id), style: { padding: '4px 8px', borderRadius: 6, background: '#f4f1e6', fontSize: 11, fontWeight: 600 } }, '✏'),
              h('button', { onClick: () => this.deleteRecurring(r.id), style: { padding: '4px 8px', borderRadius: 6, background: '#fef2f2', color: '#b91c1c', fontSize: 11, fontWeight: 600 } }, '✕'),
            ),
          );
        }),
      ]) : null,
      recurring.length > 0 ? h('div', { style: { height: 12 } }) : null,
      this.card([
        this.sectionHeader('By Category', 'زمرے کے مطابق',
          h('div', { style: { display: 'flex', gap: 5 } },
            scopeBtn('Monthly', 'ماہانہ', 'month'),
            scopeBtn('Overall', 'مجموعی', 'all'),
          ),
        ),
        ...catList.map(([cat, v]) => {
          const total = v.inc + v.exp;
          const pct = Math.round((total / maxCatAmt) * 100);
          return h('div', {
            key: cat,
            onClick: () => this.setState({ ledgerDetailModal: { type: 'category', category: cat, scope: catScope } }),
            title: 'View transactions / تفصیل دیکھیں',
            style: { display: 'flex', alignItems: 'center', gap: 10, padding: '8px 6px', borderTop: '1px solid #f9f6ee', cursor: 'pointer', borderRadius: 8, transition: 'background .12s' },
            onMouseEnter: e => { e.currentTarget.style.background = '#f9fbf8'; },
            onMouseLeave: e => { e.currentTarget.style.background = 'transparent'; },
          },
            h('div', { style: { fontSize: 16, width: 28, textAlign: 'center', flexShrink: 0 } }, catMap[cat] || '💡'),
            h('div', { style: { flex: 1, minWidth: 0 } },
              h('div', { style: { display: 'flex', alignItems: 'center', gap: 6 } },
                h('span', { style: { fontWeight: 600, fontSize: 13, color: '#1a2b1f' } }, cat),
                h('span', { style: { fontSize: 11, color: '#7a7663' } }, '›'),
              ),
              h('div', { style: { height: 4, background: '#f2eee2', borderRadius: 2, marginTop: 4 } },
                h('div', { style: { height: '100%', width: pct + '%', borderRadius: 2, background: v.exp > v.inc ? '#b91c1c' : '#0f6b4b' } }),
              ),
            ),
            h('div', { className: 'mono', style: { fontSize: 13, fontWeight: 700, textAlign: 'right', flexShrink: 0, minWidth: 80 } },
              v.inc > 0 ? h('span', { style: { color: '#0f6b4b' } }, '+' + this.fmtPKR(v.inc)) : null,
              v.inc > 0 && v.exp > 0 ? ' ' : null,
              v.exp > 0 ? h('span', { style: { color: '#b91c1c' } }, '-' + this.fmtPKR(v.exp)) : null,
            ),
          );
        }),
        catList.length === 0 ? h('div', { key: 'nocat', style: { padding: '12px 0', color: '#7a7663', fontSize: 13 } },
          catScope === 'month' ? 'No entries in ' + (monthFilter ? monthName : 'this month') + '. Switch to Overall to see earlier ones.' : 'No entries yet.') : null,
      ]),
      h('div', { style: { height: 12 } }),
      this.card([
        this.sectionHeader('Transactions', 'لین دین', h('span', { style: { fontSize: 12, color: '#7a7663' } }, expEntries.length + ' entries')),
        ...(expEntries.length === 0 ? [h('div', { key: 'empty', style: { padding: '14px 0', color: '#7a7663', fontSize: 13 } }, 'No entries yet. Tap + Entry to start.')] : expEntries.map((le, i) => {
          const acc = accs.find(a => a.id === le.accountId);
          const isInc = le.type === 'income';
          return h('div', { key: le.id, style: { display: 'flex', alignItems: 'center', gap: 10, padding: '8px 0', borderTop: i === 0 ? 'none' : '1px solid #f2eee2' } },
            h('div', { style: { fontSize: 16, width: 32, textAlign: 'center', flexShrink: 0 } }, catMap[le.category] || '💡'),
            h('div', { style: { flex: 1, minWidth: 0 } },
              h('div', { style: { fontWeight: 600, fontSize: 13, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' } }, le.category),
              h('div', { style: { fontSize: 11, color: '#7a7663', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' } },
                (le.note || (isInc ? 'Income' : 'Expense')) + (acc ? ' · ' + acc.emoji + ' ' + acc.name : ''),
              ),
            ),
            h('div', { style: { textAlign: 'right', flexShrink: 0 } },
              h('div', { className: 'mono', style: { fontWeight: 700, fontSize: 13, color: isInc ? '#0f6b4b' : '#b91c1c' } }, (isInc ? '+ ' : '- ') + this.fmtPKR(le.amount)),
              h('div', { style: { fontSize: 10, color: '#7a7663' } }, this.fmtDate(le.date) + (this._idTime(le.id) ? ' · ' + this._idTime(le.id) : '')),
            ),
            h('div', { style: { display: 'flex', gap: 4, flexShrink: 0 } },
              h('button', { onClick: e => { e.stopPropagation(); this.openLedgerModal(le.id); }, style: { padding: '4px 8px', borderRadius: 6, background: '#f4f1e6', fontSize: 11, fontWeight: 600 } }, '✏'),
              h('button', { onClick: e => { e.stopPropagation(); this.deleteLedgerEntry(le.id); }, style: { padding: '4px 8px', borderRadius: 6, background: '#fef2f2', color: '#b91c1c', fontSize: 11, fontWeight: 600 } }, '✕'),
            ),
          );
        })),
      ]),
      ] : []),

      // === PLANS SECTION ===
      ...(ls === 'plans' ? [
      h('div', { style: { display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 8, marginBottom: 14 } },
        this.card([
          h('div', { style: { fontSize: 10, fontWeight: 700, color: '#7a7663', textTransform: 'uppercase' } }, 'Active Plans'),
          h('div', { className: 'ur', style: { fontSize: 9, color: '#7a7663' } }, 'فعال پلانز'),
          h('div', { className: 'mono', style: { fontSize: 22, fontWeight: 800, color: '#0f6b4b', marginTop: 4 } }, activePlansList.length),
        ]),
        this.card([
          h('div', { style: { fontSize: 10, fontWeight: 700, color: '#7a7663', textTransform: 'uppercase' } }, 'Collected'),
          h('div', { className: 'ur', style: { fontSize: 9, color: '#7a7663' } }, 'وصول شدہ'),
          h('div', { className: 'mono', style: { fontSize: 16, fontWeight: 800, color: '#0f6b4b', marginTop: 4 } }, this.fmtPKR(totalCollected)),
        ]),
        this.card([
          h('div', { style: { fontSize: 10, fontWeight: 700, color: '#7a7663', textTransform: 'uppercase' } }, 'Pending'),
          h('div', { className: 'ur', style: { fontSize: 9, color: '#7a7663' } }, 'بقایا'),
          h('div', { className: 'mono', style: { fontSize: 16, fontWeight: 800, color: '#b91c1c', marginTop: 4 } }, this.fmtPKR(totalPending)),
        ]),
      ),
      h('div', { style: { display: 'flex', gap: 8, marginBottom: 14 } },
        this.canUse('plans') && h('button', { onClick: () => this.go('newplan'), style: { flex: 1, padding: '10px 16px', borderRadius: 10, background: '#0f6b4b', color: 'white', fontWeight: 700, fontSize: 13 } }, '＋ New Plan'),
        this.canUse('plans') && h('button', { onClick: () => this.go('plans'), style: { flex: 1, padding: '10px 16px', borderRadius: 10, background: '#f4f1e6', color: '#3a4a3f', fontWeight: 700, fontSize: 13, border: '1px solid #ece8dc' } }, '📋 All Plans'),
      ),
      activePlansList.length > 0 ? this.card([
        this.sectionHeader('Active Plans', 'فعال پلانز'),
        ...activePlansList.slice(0, 10).map((pl, i) => {
          const c = (this.state.customers || []).find(x => x.id === pl.customerId);
          const p = (this.state.products || []).find(x => x.id === pl.productId);
          const paid = (pl.schedule || []).filter(s => s.paid).length;
          const total = (pl.schedule || []).length;
          const collected = (pl.schedule || []).filter(s => s.paid).reduce((ss, s) => ss + (s.amountPaid || s.amount), 0);
          const pct = total > 0 ? Math.round(paid / total * 100) : 0;
          return h('div', { key: pl.id, onClick: () => this.openPlan(pl), style: { cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 10, padding: '10px 0', borderTop: i === 0 ? 'none' : '1px solid #f2eee2' } },
            h('div', { style: { width: 36, height: 36, borderRadius: 10, background: '#eaf5ee', color: '#0f6b4b', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, fontSize: 13, flexShrink: 0 } }, paid + '/' + total),
            h('div', { style: { flex: 1, minWidth: 0 } },
              h('div', { style: { fontWeight: 700, fontSize: 13, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' } }, c ? c.name : 'Unknown'),
              h('div', { style: { fontSize: 11, color: '#7a7663', marginTop: 2 } }, (p ? p.name : '') + ' · ' + this.fmtPKR(collected) + ' collected'),
              h('div', { style: { height: 4, background: '#f2eee2', borderRadius: 2, marginTop: 4 } },
                h('div', { style: { height: '100%', width: pct + '%', borderRadius: 2, background: '#0f6b4b', transition: 'width .3s' } }),
              ),
            ),
            h('div', { style: { color: '#7a7663', fontSize: 16, flexShrink: 0 } }, '›'),
          );
        }),
      ]) : h('div', { style: { textAlign: 'center', padding: '40px 20px', color: '#7a7663' } },
        h('div', { style: { fontSize: 48, marginBottom: 12 } }, '📋'),
        h('div', { style: { fontWeight: 800, fontSize: 16, color: '#3a4a3f' } }, 'No active plans'),
        h('div', { className: 'ur', style: { fontSize: 13 } }, 'کوئی فعال پلان نہیں'),
      ),
      recentPayments.length > 0 ? h('div', { style: { height: 12 } }) : null,
      recentPayments.length > 0 ? this.card([
        this.sectionHeader('Recent Payments', 'حالیہ ادائیگیاں'),
        ...recentPayments.slice(0, 15).map((rp, i) => {
          const acc = accs.find(a => a.id === rp.installment.accountId);
          return h('div', { key: 'rp' + i, style: { display: 'flex', alignItems: 'center', gap: 10, padding: '8px 0', borderTop: i === 0 ? 'none' : '1px solid #f2eee2' } },
            h('div', { style: { fontSize: 16, width: 32, textAlign: 'center', flexShrink: 0 } }, '💰'),
            h('div', { style: { flex: 1, minWidth: 0 } },
              h('div', { style: { fontWeight: 600, fontSize: 13, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' } }, (rp.customer ? rp.customer.name : 'Unknown') + ' — #' + rp.installment.n),
              h('div', { style: { fontSize: 11, color: '#7a7663' } }, (rp.product ? rp.product.name : '') + (acc ? ' · ' + acc.emoji + ' ' + acc.name : '') + ' · ' + this.fmtDate(rp.installment.paidDate)),
            ),
            h('div', { className: 'mono', style: { fontWeight: 700, fontSize: 13, color: '#0f6b4b', flexShrink: 0 } }, '+ ' + this.fmtPKR(rp.installment.amountPaid || rp.installment.amount)),
          );
        }),
      ]) : null,
      ] : []),

      // === UDHAR SECTION ===
      ...(ls === 'udhar' ? [
      h('div', { style: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginBottom: 14 } },
        this.card([
          h('div', { style: { fontSize: 10, fontWeight: 700, color: '#b91c1c', textTransform: 'uppercase' } }, 'You Will Get'),
          h('div', { className: 'ur', style: { fontSize: 9, color: '#7a7663' } }, 'آپ کو ملیں گے'),
          h('div', { className: 'mono', style: { fontSize: 20, fontWeight: 800, color: '#b91c1c', marginTop: 4 } }, this.fmtPKR(lentTotal)),
          h('div', { style: { fontSize: 10, color: '#7a7663', marginTop: 2 } }, lentOut.length + ' pending'),
        ]),
        this.card([
          h('div', { style: { fontSize: 10, fontWeight: 700, color: '#0f6b4b', textTransform: 'uppercase' } }, 'You Will Give'),
          h('div', { className: 'ur', style: { fontSize: 9, color: '#7a7663' } }, 'آپ نے دینے ہیں'),
          h('div', { className: 'mono', style: { fontSize: 20, fontWeight: 800, color: '#0f6b4b', marginTop: 4 } }, this.fmtPKR(borrowedTotal)),
          h('div', { style: { fontSize: 10, color: '#7a7663', marginTop: 2 } }, borrowed.length + ' pending'),
        ]),
      ),
      h('div', { style: { display: 'flex', gap: 8, marginBottom: 14 } },
        h('button', { onClick: () => this.openUdpiModal(), style: { flex: 1, padding: '10px 16px', borderRadius: 10, background: '#0f6b4b', color: 'white', fontWeight: 700, fontSize: 13 } }, '＋ New Entry'),
        this.canUse('udharbook') && h('button', { onClick: () => this.go('udharbook'), style: { flex: 1, padding: '10px 16px', borderRadius: 10, background: '#f4f1e6', color: '#3a4a3f', fontWeight: 700, fontSize: 13, border: '1px solid #ece8dc' } }, '📒 Full Udhar Book'),
      ),
      (lentOut.length > 0 || borrowed.length > 0) ? this.card([
        this.sectionHeader('Outstanding / بقایا', '', h('span', { style: { fontSize: 12, color: '#7a7663' } }, (lentOut.length + borrowed.length) + ' entries')),
        ...[...lentOut, ...borrowed].slice(0, 20).map((u, i) => {
          const acc = accs.find(a => a.id === u.accountId);
          const isLent = u.direction === 'lent';
          return h('div', { key: u.id, style: { display: 'flex', alignItems: 'center', gap: 10, padding: '8px 0', borderTop: i === 0 ? 'none' : '1px solid #f2eee2' } },
            h('div', { style: { fontSize: 16, width: 32, textAlign: 'center', flexShrink: 0 } }, isLent ? '💸' : '📥'),
            h('div', { style: { flex: 1, minWidth: 0 } },
              h('div', { style: { fontWeight: 600, fontSize: 13 } }, u.person),
              h('div', { style: { fontSize: 11, color: '#7a7663' } }, (isLent ? 'Lent' : 'Borrowed') + (u.note ? ' · ' + u.note : '') + (acc ? ' · ' + acc.name : '') + ' · ' + this.fmtDate(u.date)),
            ),
            h('div', { className: 'mono', style: { fontWeight: 700, fontSize: 13, color: isLent ? '#b91c1c' : '#3b82f6', flexShrink: 0 } }, this.fmtPKR(u.amount)),
            h('div', { style: { display: 'flex', gap: 4, flexShrink: 0 } },
              h('button', { onClick: () => this.markUdpiReturned(u.id), style: { padding: '4px 8px', borderRadius: 6, background: '#eaf5ee', color: '#0f6b4b', fontSize: 11, fontWeight: 600 } }, '✅'),
              h('button', { onClick: () => this.openUdharSlip(u.id), title: 'Slip (PDF)', 'aria-label': 'Udhar slip', style: { padding: '4px 8px', borderRadius: 6, background: '#f4f1e6', fontSize: 11, fontWeight: 600 } }, '🧾'),
              h('button', { onClick: () => this.openUdpiModal(u.id), style: { padding: '4px 8px', borderRadius: 6, background: '#f4f1e6', fontSize: 11, fontWeight: 600 } }, '✏'),
              h('button', { onClick: () => this.deleteUdpiEntry(u.id), style: { padding: '4px 8px', borderRadius: 6, background: '#fef2f2', color: '#b91c1c', fontSize: 11, fontWeight: 600 } }, '✕'),
            ),
          );
        }),
      ]) : h('div', { style: { textAlign: 'center', padding: '40px 20px', color: '#7a7663' } },
        h('div', { style: { fontSize: 48, marginBottom: 12 } }, '🤝'),
        h('div', { style: { fontWeight: 800, fontSize: 16, color: '#3a4a3f' } }, 'No outstanding entries'),
        h('div', { className: 'ur', style: { fontSize: 13 } }, 'کوئی بقایا نہیں'),
      ),
      ] : []),

      this.renderLedgerModal(),
      this.renderRecurringModal(),
      this.renderUdpiModal(),
    );
  }

  renderLedgerModal() {
    const h = this.h;
    const m = this.state.ledgerModal;
    if (!m.open) return null;
    const accs = this.getAccounts();
    const inpStyle = { width: '100%', border: '1px solid #ece8dc', borderRadius: 10, padding: '10px 12px', fontSize: 14, background: '#fdfcf8', outline: 'none' };
    const setM = (k, v) => this.setState({ ledgerModal: { ...m, [k]: v } });
    const typeBtn = (label, val, color) => h('button', { key: val, onClick: () => setM('type', val), style: { flex: 1, padding: '10px', borderRadius: 10, fontSize: 13, fontWeight: 700, background: m.type === val ? (val === 'income' ? '#eaf5ee' : '#fef2f2') : '#f4f1e6', color: m.type === val ? color : '#7a7663', border: '1.5px solid ' + (m.type === val ? color : '#ece8dc') } }, label);

    return h('div', { onClick: e => { if (e.target === e.currentTarget) this.closeLedgerModal(); }, style: { position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 100, padding: 16 } },
      h('div', { onClick: e => e.stopPropagation(), style: { background: '#fdfcf8', borderRadius: 16, padding: 24, width: '100%', maxWidth: 400, maxHeight: '90vh', overflowY: 'auto' } },
        h('div', { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 } },
          h('div', { style: { fontSize: 18, fontWeight: 800 } }, m.editId ? 'Edit Entry' : 'Add Entry', ' ', h('span', { className: 'ur', style: { fontSize: 14, fontWeight: 400, color: '#7a7663' } }, m.editId ? 'ترمیم' : 'نیا اندراج')),
          h('button', { onClick: () => this.closeLedgerModal(), style: { width: 32, height: 32, borderRadius: '50%', background: '#f4f1e6', fontSize: 15, display: 'flex', alignItems: 'center', justifyContent: 'center' } }, '✕'),
        ),
        h('div', { style: { display: 'flex', gap: 8, marginBottom: 14 } },
          typeBtn('⬆ Income / آمدنی', 'income', '#0f6b4b'),
          typeBtn('⬇ Expense / خرچ', 'expense', '#b91c1c'),
        ),
        h('div', { style: { marginBottom: 14 } },
          h('div', { style: { fontSize: 12, fontWeight: 600, color: '#3a4a3f', marginBottom: 6 } }, 'Amount (Rs) ', h('span', { className: 'ur', style: { color: '#7a7663', fontWeight: 400 } }, 'رقم')),
          h('input', { type: 'number', min: 0, value: m.amount, onChange: e => setM('amount', e.target.value), placeholder: '0', style: { ...inpStyle, fontSize: 20, fontWeight: 700 } }),
        ),
        h('div', { style: { marginBottom: 14 } },
          h('div', { style: { fontSize: 12, fontWeight: 600, color: '#3a4a3f', marginBottom: 6 } }, 'Category ', h('span', { className: 'ur', style: { color: '#7a7663', fontWeight: 400 } }, 'زمرہ')),
          this.categoryPicker(m, setM),
        ),
        h('div', { style: { marginBottom: 14 } },
          h('div', { style: { fontSize: 12, fontWeight: 600, color: '#3a4a3f', marginBottom: 6 } }, 'Account ', h('span', { className: 'ur', style: { color: '#7a7663', fontWeight: 400 } }, 'اکاؤنٹ')),
          h('div', { style: { display: 'grid', gridTemplateColumns: 'repeat(' + Math.min(accs.length, 3) + ',1fr)', gap: 6 } },
            ...accs.map(acc => h('button', { key: acc.id, onClick: () => setM('accountId', acc.id), style: { padding: '10px 8px', borderRadius: 10, fontSize: 12, fontWeight: 600, textAlign: 'center', background: m.accountId === acc.id ? '#eaf5ee' : '#f4f1e6', color: m.accountId === acc.id ? '#0f6b4b' : '#3a4a3f', border: '1.5px solid ' + (m.accountId === acc.id ? '#0f6b4b' : '#ece8dc') } },
              h('div', { style: { fontSize: 18, marginBottom: 2 } }, acc.emoji),
              h('div', {}, acc.name),
              h('div', { className: 'mono', style: { fontSize: 10, color: '#7a7663', marginTop: 2 } }, '💰 ' + this.fmtPKR(this.accExpenseBal(acc.id))),
            )),
          ),
        ),
        h('div', { style: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 14 } },
          h('div', {},
            h('div', { style: { fontSize: 12, fontWeight: 600, color: '#3a4a3f', marginBottom: 6 } }, 'Date ', h('span', { className: 'ur', style: { color: '#7a7663', fontWeight: 400 } }, 'تاریخ')),
            h('input', { type: 'date', value: m.date, onChange: e => setM('date', e.target.value), style: inpStyle }),
          ),
          h('div', {},
            h('div', { style: { fontSize: 12, fontWeight: 600, color: '#3a4a3f', marginBottom: 6 } }, 'Note ', h('span', { className: 'ur', style: { color: '#7a7663', fontWeight: 400 } }, 'نوٹ')),
            h('input', { type: 'text', value: m.note, onChange: e => setM('note', e.target.value), placeholder: 'Optional', style: inpStyle }),
          ),
        ),
        h('button', { onClick: () => this.submitLedgerEntry(), style: { width: '100%', padding: '14px', borderRadius: 12, background: m.type === 'income' ? '#0f6b4b' : '#b91c1c', color: 'white', fontSize: 15, fontWeight: 800 } }, m.editId ? 'Save Changes' : (m.type === 'income' ? '⬆ Add Income' : '⬇ Add Expense')),
      ),
    );
  }

  renderRecurringModal() {
    const h = this.h;
    const m = this.state.recurringModal;
    if (!m.open) return null;
    const accs = this.getAccounts();
    const inpStyle = { width: '100%', border: '1px solid #ece8dc', borderRadius: 10, padding: '10px 12px', fontSize: 14, background: '#fdfcf8', outline: 'none' };
    const setM = (k, v) => this.setState({ recurringModal: { ...m, [k]: v } });
    const typeBtn = (label, val, color) => h('button', { key: val, onClick: () => setM('type', val), style: { flex: 1, padding: '10px', borderRadius: 10, fontSize: 13, fontWeight: 700, background: m.type === val ? (val === 'income' ? '#eaf5ee' : '#fef2f2') : '#f4f1e6', color: m.type === val ? color : '#7a7663', border: '1.5px solid ' + (m.type === val ? color : '#ece8dc') } }, label);

    return h('div', { onClick: e => { if (e.target === e.currentTarget) this.closeRecurringModal(); }, style: { position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 100, padding: 16 } },
      h('div', { onClick: e => e.stopPropagation(), style: { background: '#fdfcf8', borderRadius: 16, padding: 24, width: '100%', maxWidth: 400, maxHeight: '90vh', overflowY: 'auto' } },
        h('div', { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 } },
          h('div', { style: { fontSize: 18, fontWeight: 800 } }, '🔄 ', m.editId ? 'Edit Recurring' : 'New Recurring', ' ', h('span', { className: 'ur', style: { fontSize: 14, fontWeight: 400, color: '#7a7663' } }, 'بار بار')),
          h('button', { onClick: () => this.closeRecurringModal(), style: { width: 32, height: 32, borderRadius: '50%', background: '#f4f1e6', fontSize: 15, display: 'flex', alignItems: 'center', justifyContent: 'center' } }, '✕'),
        ),
        h('div', { style: { display: 'flex', gap: 8, marginBottom: 14 } },
          typeBtn('⬆ Income', 'income', '#0f6b4b'),
          typeBtn('⬇ Expense', 'expense', '#b91c1c'),
        ),
        h('div', { style: { marginBottom: 14 } },
          h('div', { style: { fontSize: 12, fontWeight: 600, color: '#3a4a3f', marginBottom: 6 } }, 'Amount (Rs) ', h('span', { className: 'ur', style: { color: '#7a7663', fontWeight: 400 } }, 'رقم')),
          h('input', { type: 'number', min: 0, value: m.amount, onChange: e => setM('amount', e.target.value), placeholder: '0', style: { ...inpStyle, fontSize: 20, fontWeight: 700 } }),
        ),
        h('div', { style: { marginBottom: 14 } },
          h('div', { style: { fontSize: 12, fontWeight: 600, color: '#3a4a3f', marginBottom: 6 } }, 'Day of month ', h('span', { className: 'ur', style: { color: '#7a7663', fontWeight: 400 } }, 'مہینے کا دن')),
          h('input', { type: 'number', min: 1, max: 28, value: m.day, onChange: e => setM('day', Math.min(28, Math.max(1, parseInt(e.target.value) || 1))), style: inpStyle }),
        ),
        h('div', { style: { marginBottom: 14 } },
          h('div', { style: { fontSize: 12, fontWeight: 600, color: '#3a4a3f', marginBottom: 6 } }, 'Category ', h('span', { className: 'ur', style: { color: '#7a7663', fontWeight: 400 } }, 'زمرہ')),
          this.categoryPicker(m, setM),
        ),
        h('div', { style: { marginBottom: 14 } },
          h('div', { style: { fontSize: 12, fontWeight: 600, color: '#3a4a3f', marginBottom: 6 } }, 'Account ', h('span', { className: 'ur', style: { color: '#7a7663', fontWeight: 400 } }, 'اکاؤنٹ')),
          h('div', { style: { display: 'grid', gridTemplateColumns: 'repeat(' + Math.min(accs.length, 3) + ',1fr)', gap: 6 } },
            ...accs.map(acc => h('button', { key: acc.id, onClick: () => setM('accountId', acc.id), style: { padding: '10px 8px', borderRadius: 10, fontSize: 12, fontWeight: 600, textAlign: 'center', background: m.accountId === acc.id ? '#eaf5ee' : '#f4f1e6', color: m.accountId === acc.id ? '#0f6b4b' : '#3a4a3f', border: '1.5px solid ' + (m.accountId === acc.id ? '#0f6b4b' : '#ece8dc') } },
              h('div', { style: { fontSize: 18, marginBottom: 2 } }, acc.emoji),
              h('div', {}, acc.name),
            )),
          ),
        ),
        h('div', { style: { marginBottom: 14 } },
          h('div', { style: { fontSize: 12, fontWeight: 600, color: '#3a4a3f', marginBottom: 6 } }, 'Note ', h('span', { className: 'ur', style: { color: '#7a7663', fontWeight: 400 } }, 'نوٹ')),
          h('input', { type: 'text', value: m.note, onChange: e => setM('note', e.target.value), placeholder: 'e.g. Shop rent', style: inpStyle }),
        ),
        h('button', { onClick: () => this.submitRecurring(), style: { width: '100%', padding: '14px', borderRadius: 12, background: '#0f6b4b', color: 'white', fontSize: 15, fontWeight: 800 } }, m.editId ? 'Save Changes' : '🔄 Add Recurring'),
      ),
    );
  }


  renderUdharStatementModal() {
    const h = this.h;
    const m = this.state.udharStatementModal;
    if (!m || !m.open) return null;

    const setM = (key, val) => {
      const updated = { ...m, [key]: val };
      if ((key === 'customTitle' || key === 'customNote') && !m.isManualEdit) {
        updated.message = this.buildUdharStatementText(
          m.personName,
          key === 'customNote' ? val : m.customNote,
          key === 'customTitle' ? val : m.customTitle
        );
      }
      this.setState({ udharStatementModal: updated });
    };

    const handleReset = () => {
      const fresh = this.buildUdharStatementText(m.personName, m.customNote, m.customTitle);
      this.setState({
        udharStatementModal: { ...m, message: fresh, isManualEdit: false }
      });
    };

    const rememberPhone = () => {
      const typed = (m.phone || '').trim();
      if (typed && typed !== this.getUdharMeta(m.personName).phone) this.setUdharMeta(m.personName, 'phone', typed);
    };

    const handleSendWhatsApp = () => {
      rememberPhone();
      const waNum = this._waPhone(m.phone);
      const url = waNum
        ? 'https://wa.me/' + waNum + '?text=' + encodeURIComponent(m.message)
        : 'https://wa.me/?text=' + encodeURIComponent(m.message);
      window.open(url, '_blank');
    };

    const handleCopy = () => {
      if (navigator.clipboard) {
        navigator.clipboard.writeText(m.message).then(() => {
          this.setState({ udharStatementModal: { ...m, copied: true } });
          setTimeout(() => {
            if (this.state.udharStatementModal) {
              this.setState({ udharStatementModal: { ...this.state.udharStatementModal, copied: false } });
            }
          }, 2000);
        });
      } else {
        alert('Statement copied!');
      }
    };

    const handlePrint = () => {
      rememberPhone();
      this.printUdharStatement(m.personName, m.customNote, m.customTitle, m.phone);
    };

    const inpStyle = { width: '100%', border: '1px solid #ece8dc', borderRadius: 10, padding: '10px 12px', fontSize: 13, background: '#fdfcf8', outline: 'none' };

    return h('div', {
      onClick: e => { if (e.target === e.currentTarget) this.closeStatementModal(); },
      style: { position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.55)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 9995, padding: 16 }
    },
      h('div', {
        onClick: e => e.stopPropagation(),
        style: { background: '#ffffff', borderRadius: 20, padding: 22, width: '100%', maxWidth: 540, maxHeight: '92vh', overflowY: 'auto', boxShadow: '0 20px 50px rgba(0,0,0,0.25)' }
      },
        // Header
        h('div', { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16, borderBottom: '1px solid #f2eee2', paddingBottom: 12 } },
          h('div', {},
            h('div', { style: { fontSize: 17, fontWeight: 800, color: '#16211c' } }, '📄 Send Statement / اسٹیٹمنٹ'),
            h('div', { className: 'ur', style: { fontSize: 12, color: '#7a7663', marginTop: 1 } }, 'نوٹ یا تفصیل لکھیں اور واٹس ایپ پر بھیجیں'),
          ),
          h('button', {
            onClick: () => this.closeStatementModal(),
            style: { width: 32, height: 32, borderRadius: '50%', background: '#f4f1e6', fontSize: 15, display: 'flex', alignItems: 'center', justifyContent: 'center', border: 'none', cursor: 'pointer' }
          }, '✕'),
        ),

        // Person & Phone Row
        h('div', { style: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 12 } },
          h('div', {},
            h('div', { style: { fontSize: 11, fontWeight: 700, color: '#3a4a3f', marginBottom: 4 } }, 'Person / نام'),
            h('div', { style: { padding: '10px 12px', background: '#f4f1e6', borderRadius: 10, fontSize: 13, fontWeight: 700, color: '#16211c' } }, m.personName),
          ),
          h('div', {},
            h('div', { style: { fontSize: 11, fontWeight: 700, color: '#3a4a3f', marginBottom: 4 } }, 'WhatsApp Phone / فون نمبر'),
            h('input', {
              type: 'text',
              value: m.phone,
              onChange: e => setM('phone', e.target.value),
              placeholder: '03001234567',
              style: inpStyle
            }),
          ),
        ),

        // Pick number from a customer / plan
        h('div', { style: { marginBottom: 12, position: 'relative' } },
          h('input', {
            type: 'text',
            value: m.pickQ || '',
            onChange: e => this.setState({ udharStatementModal: { ...m, pickQ: e.target.value } }),
            placeholder: '🔍 Pick number: customer name, phone or voucher / گاہک تلاش کریں',
            style: { ...inpStyle, fontSize: 12 }
          }),
          (() => {
            const hits = this._statementPhoneMatches(m.pickQ);
            if (!m.pickQ || m.pickQ.trim().length < 2) return null;
            return h('div', { style: { border: '1px solid #ece8dc', borderRadius: 10, marginTop: 4, background: '#fff', overflow: 'hidden' } },
              hits.length ? hits.map(({ c, vch }) => h('div', {
                key: c.id,
                onClick: () => this.setState({ udharStatementModal: { ...m, phone: c.phone, pickQ: '' } }),
                style: { padding: '8px 12px', fontSize: 12.5, cursor: 'pointer', borderBottom: '1px solid #f2eee2', display: 'flex', justifyContent: 'space-between', gap: 8 }
              },
                h('span', { style: { fontWeight: 700, color: '#16211c' } }, c.name, vch.length ? h('span', { style: { fontWeight: 500, color: '#7a7663' } }, ' · ' + vch.join(', ')) : null),
                h('span', { style: { color: '#0f6b4f', fontWeight: 700, whiteSpace: 'nowrap' } }, c.phone)
              )) : h('div', { style: { padding: '8px 12px', fontSize: 12, color: '#7a7663' } }, 'No customer found / کوئی گاہک نہیں ملا')
            );
          })(),
        ),

        // Statement Title input
        h('div', { style: { marginBottom: 12 } },
          h('div', { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 4 } },
            h('div', { style: { fontSize: 11, fontWeight: 700, color: '#3a4a3f' } }, 'Statement Title / عنوان'),
            h('div', { className: 'ur', style: { fontSize: 10, color: '#7a7663' } }, 'اسٹیٹمنٹ کا ہیڈر'),
          ),
          h('input', {
            type: 'text',
            value: m.customTitle,
            onChange: e => setM('customTitle', e.target.value),
            placeholder: 'e.g. Statement — ' + m.personName + ' (iPhone etc)',
            style: inpStyle
          }),
        ),

        // Custom Note / Items input
        h('div', { style: { marginBottom: 14 } },
          h('div', { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 4 } },
            h('div', { style: { fontSize: 11, fontWeight: 700, color: '#3a4a3f' } }, 'Custom Note / Items / اضافی تفصیل یا سامان'),
            h('div', { className: 'ur', style: { fontSize: 10, color: '#7a7663' } }, 'یہ نوٹ اسٹیٹمنٹ میں شامل ہوگا'),
          ),
          h('input', {
            type: 'text',
            value: m.customNote,
            onChange: e => setM('customNote', e.target.value),
            placeholder: 'مثلاً: Babar ali khan meta saleka iPhone etc / Note ya saman...',
            style: inpStyle
          }),
        ),

        // Message Preview / Editor
        h('div', { style: { marginBottom: 16 } },
          h('div', { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 5 } },
            h('div', { style: { fontSize: 11, fontWeight: 700, color: '#3a4a3f' } }, 'Message Preview / پیغام (آپ ترمیم بھی کر سکتے ہیں)'),
            h('button', {
              onClick: handleReset,
              title: 'Reset to auto-generated text',
              style: { background: 'none', border: 'none', color: '#0f6b4b', fontSize: 11, fontWeight: 700, cursor: 'pointer' }
            }, '↺ Reset / ری سیٹ'),
          ),
          h('textarea', {
            rows: 9,
            value: m.message,
            onChange: e => this.setState({ udharStatementModal: { ...m, message: e.target.value, isManualEdit: true } }),
            style: { width: '100%', border: '2px solid #000000', borderRadius: 10, padding: '12px 14px', fontSize: 13, fontFamily: 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif', fontWeight: 600, color: '#000000', background: '#ffffff', outline: 'none', resize: 'vertical', lineHeight: 1.6 }
          }),
        ),

        // Action Buttons
        h('div', { style: { display: 'flex', gap: 8, flexWrap: 'wrap' } },
          h('button', {
            onClick: handleSendWhatsApp,
            style: { flex: 2, minWidth: 160, padding: '12px 16px', borderRadius: 12, background: '#25D366', color: '#ffffff', fontWeight: 800, fontSize: 14, border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6 }
          }, '💬 Send WhatsApp / بھیجیں'),
          h('button', {
            onClick: handleCopy,
            style: { flex: 1, minWidth: 110, padding: '12px 14px', borderRadius: 12, background: m.copied ? '#dcfce7' : '#f4f1e6', color: m.copied ? '#15803d' : '#3a4a3f', fontWeight: 700, fontSize: 13, border: '1px solid ' + (m.copied ? '#86efac' : '#ece8dc'), cursor: 'pointer' }
          }, m.copied ? '✓ Copied!' : '📋 Copy'),
          h('button', {
            onClick: handlePrint,
            style: { padding: '12px 14px', borderRadius: 12, background: '#f4f1e6', color: '#3a4a3f', fontWeight: 700, fontSize: 13, border: '1px solid #ece8dc', cursor: 'pointer' }
          }, '🖨 PDF'),
        ),
      )
    );
  }

  renderUdpiModal() {
    const h = this.h;
    const m = this.state.udpiModal;
    if (!m.open) return null;
    const accs = this.getAccounts();
    const inpStyle = { width: '100%', border: '1px solid #ece8dc', borderRadius: 10, padding: '10px 12px', fontSize: 14, background: '#fdfcf8', outline: 'none' };
    const setM = (k, v) => this.setState({ udpiModal: { ...m, [k]: v } });
    const dirBtn = (label, val, color) => h('button', { key: val, onClick: () => setM('direction', val), style: { flex: 1, padding: '10px', borderRadius: 10, fontSize: 13, fontWeight: 700, background: m.direction === val ? (val === 'lent' ? '#fef2f2' : '#eff6ff') : '#f4f1e6', color: m.direction === val ? color : '#7a7663', border: '1.5px solid ' + (m.direction === val ? color : '#ece8dc') } }, label);

    return h('div', { onClick: e => { if (e.target === e.currentTarget) this.closeUdpiModal(); }, style: { position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 100, padding: 16 } },
      h('div', { onClick: e => e.stopPropagation(), style: { background: '#fdfcf8', borderRadius: 16, padding: 24, width: '100%', maxWidth: 400, maxHeight: '90vh', overflowY: 'auto' } },
        h('div', { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 } },
          h('div', { style: { fontSize: 18, fontWeight: 800 } }, '💸 ', m.editId ? 'Edit Udhar' : 'New Udhar', ' ', h('span', { className: 'ur', style: { fontSize: 14, fontWeight: 400, color: '#7a7663' } }, 'اُدھار')),
          h('button', { onClick: () => this.closeUdpiModal(), style: { width: 32, height: 32, borderRadius: '50%', background: '#f4f1e6', fontSize: 15, display: 'flex', alignItems: 'center', justifyContent: 'center' } }, '✕'),
        ),
        h('div', { style: { display: 'flex', gap: 8, marginBottom: 14 } },
          dirBtn('💸 I Lent / میں نے دیا', 'lent', '#b91c1c'),
          dirBtn('📥 I Borrowed / میں نے لیا', 'borrowed', '#3b82f6'),
        ),
        h('div', { style: { marginBottom: 14 } },
          h('div', { style: { fontSize: 12, fontWeight: 600, color: '#3a4a3f', marginBottom: 6 } }, 'Person ', h('span', { className: 'ur', style: { color: '#7a7663', fontWeight: 400 } }, 'شخص کا نام')),
          h('input', { type: 'text', value: m.person, onChange: e => setM('person', e.target.value), placeholder: 'Name...', style: inpStyle }),
        ),
        h('div', { style: { marginBottom: 14 } },
          h('div', { style: { fontSize: 12, fontWeight: 600, color: '#3a4a3f', marginBottom: 6 } }, 'Amount (Rs) ', h('span', { className: 'ur', style: { color: '#7a7663', fontWeight: 400 } }, 'رقم')),
          h('input', { type: 'number', min: 0, value: m.amount, onChange: e => setM('amount', e.target.value), placeholder: '0', style: { ...inpStyle, fontSize: 20, fontWeight: 700 } }),
        ),
        h('div', { style: { marginBottom: 14 } },
          h('div', { style: { fontSize: 12, fontWeight: 600, color: '#3a4a3f', marginBottom: 6 } }, 'Account ', h('span', { className: 'ur', style: { color: '#7a7663', fontWeight: 400 } }, 'اکاؤنٹ')),
          h('div', { style: { display: 'grid', gridTemplateColumns: 'repeat(' + Math.min(accs.length, 3) + ',1fr)', gap: 6 } },
            ...accs.map(acc => h('button', { key: acc.id, onClick: () => setM('accountId', acc.id), style: { padding: '10px 8px', borderRadius: 10, fontSize: 12, fontWeight: 600, textAlign: 'center', background: m.accountId === acc.id ? '#eaf5ee' : '#f4f1e6', color: m.accountId === acc.id ? '#0f6b4b' : '#3a4a3f', border: '1.5px solid ' + (m.accountId === acc.id ? '#0f6b4b' : '#ece8dc') } },
              h('div', { style: { fontSize: 18, marginBottom: 2 } }, acc.emoji),
              h('div', {}, acc.name),
            )),
          ),
        ),
        h('div', { style: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 14 } },
          h('div', {},
            h('div', { style: { fontSize: 12, fontWeight: 600, color: '#3a4a3f', marginBottom: 6 } }, 'Date ', h('span', { className: 'ur', style: { color: '#7a7663', fontWeight: 400 } }, 'تاریخ')),
            h('input', { type: 'date', value: m.date, onChange: e => setM('date', e.target.value), style: inpStyle }),
          ),
          h('div', {},
            h('div', { style: { fontSize: 12, fontWeight: 600, color: '#3a4a3f', marginBottom: 6 } }, 'Time ', h('span', { className: 'ur', style: { color: '#7a7663', fontWeight: 400 } }, 'وقت')),
            h('input', { type: 'time', value: m.time || '', onChange: e => setM('time', e.target.value), style: inpStyle }),
          ),
        ),
        h('div', { style: { marginBottom: 14 } },
          h('div', { style: { fontSize: 12, fontWeight: 600, color: '#3a4a3f', marginBottom: 6 } }, 'Due Date (Optional) ', h('span', { className: 'ur', style: { color: '#7a7663', fontWeight: 400 } }, 'واپسی تاریخ')),
          h('input', { type: 'date', value: m.dueDate || '', onChange: e => setM('dueDate', e.target.value), style: inpStyle }),
        ),
        h('div', { style: { marginBottom: 14 } },
          h('div', { style: { fontSize: 12, fontWeight: 600, color: '#3a4a3f', marginBottom: 6 } }, 'Note ', h('span', { className: 'ur', style: { color: '#7a7663', fontWeight: 400 } }, 'نوٹ')),
          h('input', { type: 'text', value: m.note, onChange: e => setM('note', e.target.value), placeholder: 'Optional', style: inpStyle }),
        ),
        h('div', { style: { marginBottom: 14 } },
          h('div', { style: { fontSize: 12, fontWeight: 600, color: '#3a4a3f', marginBottom: 6 } }, 'Category ', h('span', { className: 'ur', style: { color: '#7a7663', fontWeight: 400 } }, 'زمرہ')),
          h('div', { style: { display: 'flex', gap: 6, flexWrap: 'wrap' } },
            ...[['', '🏷 None'], ['business', '💼 Business'], ['personal', '👤 Personal'], ['family', '👨‍👩‍👧 Family'], ['emergency', '🚨 Emergency']].map(([val, label]) =>
              h('button', { key: val, onClick: () => setM('category', val), style: { padding: '6px 10px', borderRadius: 8, fontSize: 11, fontWeight: 600, background: m.category === val ? '#eaf5ee' : '#f4f1e6', color: m.category === val ? '#0f6b4b' : '#7a7663', border: '1.5px solid ' + (m.category === val ? '#0f6b4b' : '#ece8dc') } }, label)
            ),
          ),
        ),
        h('div', { style: { marginBottom: 14 } },
          h('div', { style: { fontSize: 12, fontWeight: 600, color: '#3a4a3f', marginBottom: 6 } }, 'Receipt / Photo ', h('span', { className: 'ur', style: { color: '#7a7663', fontWeight: 400 } }, 'رسید / تصویر')),
          h('div', { style: { display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' } },
            h('label', { style: { padding: '8px 14px', borderRadius: 10, background: '#eaf5ee', border: '1.5px dashed #0f6b4b', cursor: 'pointer', fontSize: 12, fontWeight: 600, color: '#0f6b4b', display: 'inline-flex', alignItems: 'center', gap: 6 } },
              '🖼 Gallery',
              h('input', { type: 'file', accept: 'image/*', onChange: (e) => this.handleUdharPhoto(e), style: { display: 'none' } }),
            ),
            h('label', { style: { padding: '8px 14px', borderRadius: 10, background: '#f4f1e6', border: '1.5px dashed #ece8dc', cursor: 'pointer', fontSize: 12, fontWeight: 600, color: '#3a4a3f', display: 'inline-flex', alignItems: 'center', gap: 6 } },
              '📷 Camera',
              h('input', { type: 'file', accept: 'image/*', capture: 'environment', onChange: (e) => this.handleUdharPhoto(e), style: { display: 'none' } }),
            ),
            m.photo ? h('div', { style: { position: 'relative', display: 'inline-flex', alignItems: 'center', marginLeft: 4 } },
              h('img', { src: m.photo, onClick: () => window.open(m.photo, '_blank'), title: 'Click to view photo', style: { width: 44, height: 44, borderRadius: 8, objectFit: 'cover', border: '1.5px solid #0f6b4b', cursor: 'pointer' } }),
              h('button', { type: 'button', onClick: () => setM('photo', null), title: 'Remove photo', style: { position: 'absolute', top: -6, right: -6, width: 20, height: 20, borderRadius: '50%', background: '#b91c1c', color: 'white', fontSize: 11, fontWeight: 800, border: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', boxShadow: '0 2px 4px rgba(0,0,0,0.25)' } }, '✕'),
            ) : null,
          ),
        ),
        h('button', { onClick: () => this.submitUdpiEntry(), style: { width: '100%', padding: '14px', borderRadius: 12, background: m.direction === 'lent' ? '#b91c1c' : '#3b82f6', color: 'white', fontSize: 15, fontWeight: 800 } }, m.editId ? 'Save Changes' : (m.direction === 'lent' ? '💸 Record Gave' : '📥 Record Got')),
      ),
    );
  }

  _parseUdharEntryMs(id, dateStr, timeStr) {
    if (dateStr) {
      if (timeStr) {
        const dt = new Date(dateStr + 'T' + timeStr + ':00').getTime();
        if (!isNaN(dt)) return dt;
      }
      const d = new Date(dateStr + 'T12:00:00').getTime();
      if (!isNaN(d)) return d;
    }
    if (!id) return 0;
    const parts = (id || '').split('_');
    for (let i = parts.length - 1; i >= 0; i--) {
      const p = parts[i];
      const ms = parseInt(p.slice(0, 8), 36);
      if (isFinite(ms) && ms > 1500000000000 && ms < 3000000000000) {
        const dateMs = dateStr ? new Date(dateStr + 'T12:00:00').getTime() : 0;
        return (dateMs && Math.abs(dateMs - ms) > 86400000 * 2) ? dateMs : Math.max(ms, dateMs);
      }
    }
    return 0;
  }

  _formatRelativeTime(ms) {
    if (!ms) return '';
    const diff = Math.max(0, Date.now() - ms);
    const mins = Math.floor(diff / 60000);
    if (mins < 1) return 'Just now';
    if (mins < 60) return mins + 'm ago';
    const hours = Math.floor(mins / 60);
    if (hours < 24) return hours + 'h ago';
    return 'Yesterday';
  }

  _getUdhar24hTransactions() {
    const entries = this.activeUdpiEntries();
    const now = Date.now();
    const cutoff = now - 24 * 60 * 60 * 1000;
    const today = this.todayStr();
    const txList = [];

    entries.forEach(u => {
      const person = (u.person || '').trim();
      if (!person) return;
      const mainMs = this._parseUdharEntryMs(u.id, u.date, u.time);
      const isMainIn24h = (mainMs >= cutoff && mainMs <= now + 3600000) || u.date === today;
      if (isMainIn24h) {
        txList.push({
          id: u.id,
          entryId: u.id,
          person,
          type: u.direction === 'lent' ? 'gave' : 'got',
          direction: u.direction,
          amount: u.amount,
          date: u.date,
          ms: mainMs,
          note: u.note || '',
          category: u.category || '',
          accountId: u.accountId,
          returned: u.returned,
          isPartialReturn: false,
        });
      }

      (u.partialReturns || []).forEach(pr => {
        const prMs = this._parseUdharEntryMs(pr.id, pr.date, pr.time);
        const isPrIn24h = (prMs >= cutoff && prMs <= now + 3600000) || pr.date === today;
        if (isPrIn24h) {
          txList.push({
            id: pr.id || (u.id + '_pr_' + pr.amount),
            entryId: u.id,
            person,
            type: 'got',
            direction: 'borrowed',
            amount: pr.amount,
            date: pr.date,
            ms: prMs,
            note: 'Partial return / واپسی' + (u.note ? ' (' + u.note + ')' : ''),
            category: u.category || '',
            accountId: u.accountId,
            returned: true,
            isPartialReturn: true,
          });
        }
      });
    });

    txList.sort((a, b) => (b.ms || 0) - (a.ms || 0) || (b.date || '').localeCompare(a.date || ''));
    return txList;
  }

  copy24hSummary = () => {
    const txList = this._getUdhar24hTransactions();
    if (txList.length === 0) { alert('No transactions in the last 24 hours / پچھلے 24 گھنٹوں میں کوئی لین دین نہیں ہے۔'); return; }
    const totalGave = txList.filter(t => t.type === 'gave').reduce((s, t) => s + t.amount, 0);
    const totalGot = txList.filter(t => t.type === 'got').reduce((s, t) => s + t.amount, 0);
    const net = totalGot - totalGave;
    const shopName = this.state.settings.shopName || this.state.settings.businessName || 'Udhar Book';
    let text = '⏱️ ' + shopName + ' — Last 24 Hours Transactions\n';
    text += '📅 ' + new Date().toLocaleDateString('en-PK', { day: '2-digit', month: 'short', year: 'numeric' }) + ' (' + new Date().toLocaleTimeString('en-PK', { hour: '2-digit', minute: '2-digit', hour12: true }) + ')\n';
    text += '━━━━━━━━━━━━━━━━━━━\n';
    text += '🔴 Gave (Lent): ' + this.fmtPKR(totalGave) + '\n';
    text += '🟢 Got (Received): ' + this.fmtPKR(totalGot) + '\n';
    text += '📊 Net: ' + (net >= 0 ? '+' : '-') + ' ' + this.fmtPKR(Math.abs(net)) + '\n';
    text += '📝 Total Entries: ' + txList.length + '\n';
    text += '━━━━━━━━━━━━━━━━━━━\n\n';
    txList.forEach(t => {
      const isGave = t.type === 'gave';
      const timeStr = t.ms ? new Date(t.ms).toLocaleTimeString('en-PK', { hour: '2-digit', minute: '2-digit', hour12: true }) : t.date;
      text += (isGave ? '🔴 Gave: ' : '🟢 Got: ') + this.fmtPKR(t.amount) + ' — ' + t.person + ' (' + timeStr + ')' + (t.note ? ' · ' + t.note : '') + '\n';
    });
    if (navigator.clipboard) navigator.clipboard.writeText(text).then(() => alert('24 Hours summary copied! / رپورٹ کاپی ہوگئی!'));
    else alert(text);
  };

  share24hWhatsApp = () => {
    const txList = this._getUdhar24hTransactions();
    if (txList.length === 0) { alert('No transactions in the last 24 hours / پچھلے 24 گھنٹوں میں کوئی لین دین نہیں ہے۔'); return; }
    const totalGave = txList.filter(t => t.type === 'gave').reduce((s, t) => s + t.amount, 0);
    const totalGot = txList.filter(t => t.type === 'got').reduce((s, t) => s + t.amount, 0);
    const net = totalGot - totalGave;
    const shopName = this.state.settings.shopName || this.state.settings.businessName || 'Udhar Book';
    let text = '⏱️ *' + shopName + ' — Last 24 Hours Udhar*\n';
    text += '📅 ' + new Date().toLocaleDateString('en-PK', { day: '2-digit', month: 'short', year: 'numeric' }) + ' (' + new Date().toLocaleTimeString('en-PK', { hour: '2-digit', minute: '2-digit', hour12: true }) + ')\n';
    text += '━━━━━━━━━━━━━━━━━━━\n';
    text += '🔴 Gave (Lent): ' + this.fmtPKR(totalGave) + '\n';
    text += '🟢 Got (Received): ' + this.fmtPKR(totalGot) + '\n';
    text += '📊 Net: ' + (net >= 0 ? '+' : '-') + ' ' + this.fmtPKR(Math.abs(net)) + '\n';
    text += '📝 Total Entries: ' + txList.length + '\n';
    text += '━━━━━━━━━━━━━━━━━━━\n\n';
    txList.forEach(t => {
      const isGave = t.type === 'gave';
      const timeStr = t.ms ? new Date(t.ms).toLocaleTimeString('en-PK', { hour: '2-digit', minute: '2-digit', hour12: true }) : t.date;
      text += (isGave ? '🔴 Gave: ' : '🟢 Got: ') + this.fmtPKR(t.amount) + ' — ' + t.person + ' (' + timeStr + ')' + (t.note ? ' · ' + t.note : '') + '\n';
    });
    window.open('https://wa.me/?text=' + encodeURIComponent(text), '_blank');
  };

  renderUdharLast24Hours() {
    const h = this.h;
    const all24h = this._getUdhar24hTransactions();
    const filter = this.state.last24hFilter || 'all';
    const q = (this.state.last24hSearch || '').toLowerCase();

    let filtered = all24h;
    if (filter === 'gave') filtered = filtered.filter(t => t.type === 'gave');
    else if (filter === 'got') filtered = filtered.filter(t => t.type === 'got');

    if (q) {
      filtered = filtered.filter(t => (t.person || '').toLowerCase().includes(q) || (t.note || '').toLowerCase().includes(q));
    }

    const totalGave = all24h.filter(t => t.type === 'gave').reduce((s, t) => s + t.amount, 0);
    const totalGot = all24h.filter(t => t.type === 'got').reduce((s, t) => s + t.amount, 0);
    const net = totalGot - totalGave;
    const gaveCount = all24h.filter(t => t.type === 'gave').length;
    const gotCount = all24h.filter(t => t.type === 'got').length;

    const accs = this.getAccounts();
    const initials = (name) => (name || '').split(' ').map(w => w[0]).slice(0, 2).join('').toUpperCase();
    const avatarColors = ['#b91c1c','#0f6b4b','#3b82f6','#a26a10','#7c3aed','#0891b2','#c2410c','#4338ca'];
    const getAvatarColor = (name) => avatarColors[Math.abs((name || '').split('').reduce((a, c) => a + c.charCodeAt(0), 0)) % avatarColors.length];

    const fBtn = (label, ur, val, count) => h('button', {
      key: val,
      onClick: () => this.setState({ last24hFilter: val }),
      style: {
        padding: '6px 12px',
        borderRadius: 8,
        fontSize: 11,
        fontWeight: 700,
        background: filter === val ? '#0f6b4f' : 'transparent',
        color: filter === val ? '#fff' : '#7a7663',
        border: filter === val ? 'none' : '1px solid #ece8dc',
        cursor: 'pointer',
        display: 'inline-flex',
        alignItems: 'center',
        gap: 5,
        transition: 'all .15s'
      }
    },
      label,
      h('span', { className: 'ur', style: { fontSize: 10, opacity: 0.8 } }, ur),
      count != null ? h('span', { style: { background: filter === val ? 'rgba(255,255,255,.24)' : '#eef1ec', color: filter === val ? '#fff' : '#6b7280', fontSize: 10, padding: '1px 5px', borderRadius: 8, fontWeight: 800 } }, count) : null
    );

    return h('div', { style: { display: 'flex', flexDirection: 'column', gap: 12, padding: '4px 0 20px' } },
      h('div', { style: { background: 'linear-gradient(135deg, #0f6b4b 0%, #15803d 100%)', borderRadius: 16, padding: '14px 16px', color: '#fff', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 } },
        h('div', {},
          h('div', { style: { fontSize: 15, fontWeight: 800, display: 'flex', alignItems: 'center', gap: 6 } },
            '⏱️ Last 24 Hours / پچھلے 24 گھنٹے',
          ),
          h('div', { style: { fontSize: 11, opacity: 0.85, marginTop: 2 } },
            'Live transactions recorded in the last 24h (' + all24h.length + ' total)',
          ),
        ),
        h('div', { style: { display: 'flex', gap: 6 } },
          h('button', { onClick: () => this.copy24hSummary(), style: { padding: '6px 10px', borderRadius: 8, background: 'rgba(255,255,255,.2)', color: '#fff', border: 'none', fontSize: 11, fontWeight: 700, cursor: 'pointer' } }, '📋 Copy'),
          h('button', { onClick: () => this.share24hWhatsApp(), style: { padding: '6px 10px', borderRadius: 8, background: '#25D366', color: '#fff', border: 'none', fontSize: 11, fontWeight: 700, cursor: 'pointer' } }, '💬 WhatsApp'),
        ),
      ),

      h('div', { style: { display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8 } },
        h('div', { style: { background: '#fef2f2', borderRadius: 12, padding: '10px 12px', border: '1px solid #fecaca', borderLeft: '4px solid #b91c1c' } },
          h('div', { style: { fontSize: 10, fontWeight: 700, color: '#b91c1c', textTransform: 'uppercase' } }, 'Gave / دیا'),
          h('div', { className: 'mono', style: { fontSize: 16, fontWeight: 800, color: '#b91c1c', marginTop: 2 } }, this.fmtPKR(totalGave)),
          h('div', { style: { fontSize: 10, color: '#7a7663', marginTop: 1 } }, gaveCount + ' entries'),
        ),
        h('div', { style: { background: '#f0fdf4', borderRadius: 12, padding: '10px 12px', border: '1px solid #bbf7d0', borderLeft: '4px solid #0f6b4b' } },
          h('div', { style: { fontSize: 10, fontWeight: 700, color: '#0f6b4b', textTransform: 'uppercase' } }, 'Got / لیا'),
          h('div', { className: 'mono', style: { fontSize: 16, fontWeight: 800, color: '#0f6b4b', marginTop: 2 } }, this.fmtPKR(totalGot)),
          h('div', { style: { fontSize: 10, color: '#7a7663', marginTop: 1 } }, gotCount + ' entries'),
        ),
        h('div', { style: { background: '#f8fafc', borderRadius: 12, padding: '10px 12px', border: '1px solid #e2e8f0', borderLeft: '4px solid #3b82f6' } },
          h('div', { style: { fontSize: 10, fontWeight: 700, color: '#3b82f6', textTransform: 'uppercase' } }, 'Net / خالص'),
          h('div', { className: 'mono', style: { fontSize: 16, fontWeight: 800, color: net >= 0 ? '#0f6b4b' : '#b91c1c', marginTop: 2 } }, (net >= 0 ? '+' : '-') + ' ' + this.fmtPKR(Math.abs(net))),
          h('div', { style: { fontSize: 10, color: '#7a7663', marginTop: 1 } }, all24h.length + ' total txns'),
        ),
      ),

      h('div', { style: { display: 'flex', gap: 6, alignItems: 'center', flexWrap: 'wrap' } },
        h('div', { style: { flex: 1, minWidth: 160, position: 'relative' } },
          h('span', { style: { position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', fontSize: 12, color: '#7a7663', pointerEvents: 'none' } }, '🔍'),
          h('input', { type: 'text', value: this.state.last24hSearch || '', onChange: e => this.setState({ last24hSearch: e.target.value }), placeholder: 'Search 24h transactions...', style: { width: '100%', border: '1px solid #ece8dc', borderRadius: 8, padding: '7px 10px 7px 30px', fontSize: 12, background: '#fdfcf8', outline: 'none' } }),
        ),
        h('div', { style: { display: 'flex', gap: 4 } },
          fBtn('All', 'سب', 'all', all24h.length),
          fBtn('Gave', 'دیا', 'gave', gaveCount),
          fBtn('Got', 'لیا', 'got', gotCount),
        ),
      ),

      filtered.length === 0
        ? h('div', { style: { textAlign: 'center', padding: '40px 20px', color: '#7a7663', background: '#fdfcf8', borderRadius: 14, border: '1px solid #ece8dc' } },
            h('div', { style: { fontSize: 44, marginBottom: 8 } }, '⏱️'),
            h('div', { style: { fontWeight: 800, fontSize: 16, color: '#1a2b1f' } }, all24h.length === 0 ? 'No transactions in the last 24 hours' : 'No matching transactions'),
            h('div', { className: 'ur', style: { fontSize: 13, marginTop: 2, color: '#8b978f' } }, all24h.length === 0 ? 'پچھلے 24 گھنٹوں میں کوئی لین دین نہیں ہوا' : 'کوئی اندراج نہیں ملا'),
            all24h.length === 0 ? h('div', { style: { marginTop: 16 } },
              h('button', { onClick: () => { this.openUdpiModal(); setTimeout(() => this.setState({ udpiModal: { ...this.state.udpiModal, direction: 'lent' } }), 50); }, style: { padding: '10px 20px', borderRadius: 10, background: '#0f6b4f', color: '#fff', fontWeight: 700, fontSize: 13, border: 'none', cursor: 'pointer' } }, '+ Record New Entry')
            ) : null
          )
        : h('div', { style: { display: 'flex', flexDirection: 'column', gap: 6 } },
            filtered.map(t => {
              const isGave = t.type === 'gave';
              const ac = getAvatarColor(t.person);
              const acc = accs.find(a => a.id === t.accountId);
              const timeFormatted = t.ms ? new Date(t.ms).toLocaleTimeString('en-PK', { hour: '2-digit', minute: '2-digit', hour12: true }) : '';
              const dateFormatted = t.date || '';
              const relTime = this._formatRelativeTime(t.ms);

              return h('div', {
                key: t.id,
                onClick: () => this.setState({ udharPerson: t.person, udharTab: 'parties' }),
                style: {
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 12,
                  padding: '12px 14px',
                  background: '#fdfcf8',
                  borderRadius: 12,
                  border: '1px solid #ece8dc',
                  borderLeft: '4px solid ' + (isGave ? '#b91c1c' : '#0f6b4b'),
                  transition: 'background .15s'
                }
              },
                h('div', {
                  style: {
                    width: 38,
                    height: 38,
                    borderRadius: 10,
                    background: ac + '18',
                    color: ac,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontWeight: 700,
                    fontSize: 13,
                    flexShrink: 0
                  }
                }, initials(t.person)),
                h('div', { style: { flex: 1, minWidth: 0 } },
                  h('div', { style: { display: 'flex', alignItems: 'center', gap: 6 } },
                    h('div', { style: { fontWeight: 700, fontSize: 14, color: '#16211c', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' } }, t.person),
                    t.isPartialReturn ? h('span', { style: { fontSize: 9, fontWeight: 700, background: '#e0f2fe', color: '#0369a1', padding: '1px 5px', borderRadius: 4 } }, 'Return') : null,
                  ),
                  h('div', { style: { fontSize: 11, color: '#7a7663', marginTop: 2, display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' } },
                    h('span', {}, isGave ? '🔴 Gave / دیا' : '🟢 Got / لیا'),
                    timeFormatted ? h('span', { style: { fontWeight: 600, color: '#3d4a44' } }, '· ' + timeFormatted) : null,
                    relTime ? h('span', { style: { color: '#0f6b4f', fontWeight: 600 } }, '(' + relTime + ')') : null,
                    acc ? h('span', {}, '· ' + acc.emoji + ' ' + acc.name) : null,
                  ),
                  t.note ? h('div', { style: { fontSize: 11, color: '#8b978f', marginTop: 2, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' } }, '📝 ' + t.note) : null,
                ),
                h('div', { style: { textAlign: 'right', flexShrink: 0 } },
                  h('div', { className: 'mono', style: { fontWeight: 800, fontSize: 14, color: isGave ? '#b91c1c' : '#0f6b4b' } },
                    (isGave ? '- ' : '+ ') + this.fmtPKR(t.amount)
                  ),
                  h('div', { style: { fontSize: 10, color: '#7a7663', marginTop: 2 } },
                    t.returned ? h('span', { style: { color: '#0f6b4b', fontWeight: 600 } }, '✓ Settled') : dateFormatted
                  )
                )
              );
            })
          )
    );
  }

  // Exact time of an entry so same-day entries order correctly: its own date+time,
  // else the id's base36 creation timestamp, else noon of its date. A backdated
  // entry (id far from its date) keeps its date.
  _udharActionMs(id, dateStr, timeStr) {
    if (dateStr && /^\d{1,2}:\d{2}$/.test(timeStr || '')) {
      const t = new Date(dateStr + 'T' + timeStr.padStart(5, '0') + ':00').getTime();
      if (!isNaN(t)) return t;
    }
    const ms = parseInt((id || '').replace(/^ud_|^udpi_|^pr_/, ''), 36);
    const dateMs = dateStr ? new Date(dateStr + 'T12:00:00').getTime() : 0;
    if (isFinite(ms) && ms > 1000000000000 && Math.abs(dateMs - ms) <= 86400000 * 2) return ms;
    return dateMs;
  }

  _getUdharParties() {
    const entries = this.activeUdpiEntries();
    const today = this.todayStr();
    const parseMs = (id, dateStr, timeStr) => this._udharActionMs(id, dateStr, timeStr);
    const map = {};
    entries.forEach(u => {
      const name = u.person.trim();
      if (!name) return;
      const key = name.toLowerCase();
      if (!map[key]) map[key] = { name, entries: [], lent: 0, borrowed: 0, lastDate: '', overdueCount: 0, phone: null, lastPaymentDate: '', actions: [] };
      map[key].entries.push(u);
      const remaining = u.amount - (u.returnedAmount || 0);
      if (u.direction === 'lent' && !u.returned) map[key].lent += remaining;
      else if (u.direction === 'borrowed' && !u.returned) map[key].borrowed += remaining;
      if (u.date > map[key].lastDate) map[key].lastDate = u.date;
      if (!u.returned && u.dueDate && u.dueDate < today) map[key].overdueCount++;
      if (u.direction === 'borrowed' && (!map[key].lastPaymentDate || u.date > map[key].lastPaymentDate)) {
        map[key].lastPaymentDate = u.date;
      }
      (u.partialReturns || []).forEach(pr => {
        if ((pr.date || '') > map[key].lastPaymentDate) map[key].lastPaymentDate = pr.date;
        map[key].actions.push({
          type: 'got',
          amount: pr.amount,
          date: pr.date,
          note: 'Partial payment',
          ms: parseMs(pr.id, pr.date, pr.time),
        });
      });
      if (u.returned && (u.returnedDate || '') > map[key].lastPaymentDate) map[key].lastPaymentDate = u.returnedDate || '';
      map[key].actions.push({
        type: u.direction === 'lent' ? 'gave' : 'got',
        amount: u.amount,
        date: u.date,
        note: u.note || '',
        ms: parseMs(u.id, u.date, u.time),
      });
    });
    return Object.values(map).map(p => {
      const phone = this._getUdharPersonPhone(p.name);
      p.actions.sort((a, b) => b.ms - a.ms);
      const latestAction = p.actions[0] || null;
      return { ...p, balance: p.lent - p.borrowed, phone, latestAction, latestMs: latestAction ? latestAction.ms : 0 };
    });
  }

  renderUdharActivity() {
    const h = this.h;
    const aq = (this.state.activitySearch || '').toLowerCase();
    const activityFilter = this.state.activityFilter || 'all';
    let entries = this.activeUdpiEntries().slice().sort((a, b) => (b.date || '').localeCompare(a.date || '') || b.id.localeCompare(a.id));
    if (aq) entries = entries.filter(u => u.person.toLowerCase().includes(aq) || (u.note || '').toLowerCase().includes(aq));
    if (activityFilter === 'gave') entries = entries.filter(u => u.direction === 'lent');
    else if (activityFilter === 'got') entries = entries.filter(u => u.direction === 'borrowed');
    else if (activityFilter === 'pending') entries = entries.filter(u => !u.returned);
    const accs = this.getAccounts();
    const grouped = {};
    entries.forEach(u => {
      const d = u.date || 'Unknown';
      if (!grouped[d]) grouped[d] = [];
      grouped[d].push(u);
    });
    const dates = Object.keys(grouped).sort((a, b) => b.localeCompare(a));
    const today = this.todayStr();
    const yesterday = (() => { const d = new Date(); d.setDate(d.getDate() - 1); return d.toISOString().slice(0, 10); })();
    const dateLabel = (d) => d === today ? 'Today / آج' : d === yesterday ? 'Yesterday / کل' : new Date(d + 'T00:00:00').toLocaleDateString('en', { weekday: 'short', day: '2-digit', month: 'short', year: 'numeric' });
    const fBtn = (label, val) => h('button', { key: val, onClick: () => this.setState({ activityFilter: val }), style: { padding: '5px 10px', borderRadius: 6, fontSize: 10, fontWeight: 600, background: activityFilter === val ? '#1a2b1f' : 'transparent', color: activityFilter === val ? 'white' : '#7a7663', border: activityFilter === val ? 'none' : '1px solid #e5e2d6' } }, label);

    return h('div', { style: { display: 'flex', flexDirection: 'column', gap: 4 } },
      h('div', { style: { display: 'flex', gap: 6, marginBottom: 8, alignItems: 'center' } },
        h('div', { style: { flex: 1, position: 'relative' } },
          h('span', { style: { position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', fontSize: 13, color: '#7a7663', pointerEvents: 'none' } }, '🔍'),
          h('input', { type: 'text', value: this.state.activitySearch || '', onChange: e => this.setState({ activitySearch: e.target.value }), placeholder: 'Search transactions...', style: { width: '100%', border: '1px solid #ece8dc', borderRadius: 8, padding: '8px 10px 8px 32px', fontSize: 12, background: '#fdfcf8', outline: 'none' } }),
        ),
      ),
      h('div', { style: { display: 'flex', gap: 4, marginBottom: 8 } },
        fBtn('All', 'all'), fBtn('Gave', 'gave'), fBtn('Got', 'got'), fBtn('Pending', 'pending'),
      ),
      entries.length === 0
        ? h('div', { style: { textAlign: 'center', padding: '40px 20px', color: '#7a7663' } },
            h('div', { style: { fontSize: 48, marginBottom: 12 } }, '📋'),
            h('div', { style: { fontWeight: 800, fontSize: 16, color: '#1a2b1f' } }, 'No activity yet'),
            h('div', { className: 'ur', style: { fontSize: 13 } }, 'ابھی تک کوئی سرگرمی نہیں'),
          )
        : dates.map(d => h('div', { key: d },
            h('div', { style: { fontSize: 11, fontWeight: 700, color: '#7a7663', padding: '10px 0 6px', textTransform: 'uppercase', letterSpacing: '0.03em', borderBottom: '1px solid #ece8dc', marginBottom: 4 } }, dateLabel(d)),
            ...grouped[d].map(u => {
              const isLent = u.direction === 'lent';
              const acc = accs.find(a => a.id === u.accountId);
              return h('div', { key: u.id, onClick: () => this.setState({ udharPerson: u.person.trim() }), style: { cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 10, padding: '10px 12px', background: '#fdfcf8', borderRadius: 10, border: '1px solid #ece8dc', borderLeft: '4px solid ' + (isLent ? '#b91c1c' : '#0f6b4b'), marginBottom: 3 } },
                h('div', { style: { width: 28, height: 28, borderRadius: 7, background: isLent ? '#fef2f2' : '#f0fdf4', color: isLent ? '#b91c1c' : '#0f6b4b', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, fontSize: 12, flexShrink: 0 } }, isLent ? '↑' : '↓'),
                h('div', { style: { flex: 1, minWidth: 0 } },
                  h('div', { style: { fontWeight: 700, fontSize: 13, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' } }, u.person.trim()),
                  h('div', { style: { fontSize: 11, color: '#7a7663', marginTop: 1 } },
                    u.note || (isLent ? 'Gave' : 'Got'),
                    acc ? ' · ' + acc.emoji + ' ' + acc.name : '',
                  ),
                ),
                h('div', { style: { textAlign: 'right', flexShrink: 0 } },
                  h('div', { className: 'mono', style: { fontWeight: 800, fontSize: 13, color: isLent ? '#b91c1c' : '#0f6b4b' } }, (isLent ? '-' : '+') + this.fmtPKR(u.amount)),
                  u.returned ? h('div', { style: { fontSize: 9, color: '#0f6b4b', fontWeight: 600 } }, '✓ Settled') : null,
                ),
              );
            }),
          )),
    );
  }

  renderUdharReports() {
    const h = this.h;
    const entries = this.activeUdpiEntries();
    const parties = this._getUdharParties();
    const today = this.todayStr();
    const months = {};
    entries.forEach(u => {
      const m = (u.date || '').substring(0, 7);
      if (!m) return;
      if (!months[m]) months[m] = { gave: 0, got: 0, count: 0, settled: 0 };
      if (u.direction === 'lent') months[m].gave += u.amount;
      else months[m].got += u.amount;
      months[m].count++;
      if (u.returned) months[m].settled++;
    });
    const monthKeys = Object.keys(months).sort().slice(-6);
    const maxAmount = Math.max(...monthKeys.map(k => Math.max(months[k].gave, months[k].got)), 1);
    const totalGave = entries.filter(u => u.direction === 'lent').reduce((s, u) => s + u.amount, 0);
    const totalGot = entries.filter(u => u.direction === 'borrowed').reduce((s, u) => s + u.amount, 0);
    const totalSettled = entries.filter(u => u.returned).length;
    const totalPending = entries.filter(u => !u.returned).length;
    const settlementRate = entries.length > 0 ? Math.round(totalSettled / entries.length * 100) : 0;
    const avgTxn = entries.length > 0 ? Math.round(entries.reduce((s, u) => s + u.amount, 0) / entries.length) : 0;
    const topDebtors = parties.filter(p => p.balance > 0).sort((a, b) => b.balance - a.balance).slice(0, 5);
    const topCreditors = parties.filter(p => p.balance < 0).sort((a, b) => a.balance - b.balance).slice(0, 5);
    const overdueEntries = entries.filter(u => !u.returned && u.dueDate && u.dueDate < today);
    const overdueAmount = overdueEntries.reduce((s, u) => s + (u.amount - (u.returnedAmount || 0)), 0);

    // ── Monthly Investment data ──────────────────────────────────
    const investMonths = {};
    entries.forEach(u => {
      const m = (u.date || '').substring(0, 7);
      if (!m) return;
      if (!investMonths[m]) investMonths[m] = { invested: 0, recovered: 0, entries: 0, settled: 0, outstanding: 0 };
      if (u.direction === 'lent') {
        investMonths[m].invested += u.amount;
        investMonths[m].entries++;
        const rec = u.returned ? u.amount : Math.min(u.amount, (u.returnedAmount || 0) || ((u.partialReturns || []).reduce((s, pr) => s + (pr.amount || 0), 0)));
        investMonths[m].recovered += rec;
        investMonths[m].outstanding += Math.max(0, u.amount - rec);
        if (u.returned || rec >= u.amount) investMonths[m].settled++;
      } else if (u.direction === 'borrowed') {
        investMonths[m].recovered += u.amount;
      }
    });
    const investMonthKeys = Object.keys(investMonths).filter(k => investMonths[k].invested > 0 || investMonths[k].recovered > 0).sort();
    const maxInvested = Math.max(...investMonthKeys.map(k => investMonths[k].invested), 1);
    const totalInvested = investMonthKeys.reduce((s, k) => s + investMonths[k].invested, 0);
    const totalRecovered = investMonthKeys.reduce((s, k) => s + investMonths[k].recovered, 0);
    const totalOutstanding = investMonthKeys.reduce((s, k) => s + investMonths[k].outstanding, 0);

    const statCard = (label, ur, value, sub, bg, ac) => h('div', { style: { background: bg, borderRadius: 12, padding: '12px 14px', border: '1px solid #ece8dc' } },
      h('div', { style: { fontSize: 10, fontWeight: 700, color: ac, textTransform: 'uppercase', letterSpacing: '0.04em' } }, label),
      h('div', { className: 'ur', style: { fontSize: 9, color: '#7a7663' } }, ur),
      h('div', { className: 'mono', style: { fontSize: 20, fontWeight: 800, color: ac, marginTop: 4 } }, value),
      sub ? h('div', { style: { fontSize: 10, color: '#7a7663', marginTop: 2 } }, sub) : null,
    );

    return h('div', { style: { display: 'flex', flexDirection: 'column', gap: 14 } },
      h('div', { style: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 } },
        statCard('Total Gave', 'کل دیا', this.fmtPKR(totalGave), entries.filter(u => u.direction === 'lent').length + ' entries', '#fef2f2', '#b91c1c'),
        statCard('Total Got', 'کل لیا', this.fmtPKR(totalGot), entries.filter(u => u.direction === 'borrowed').length + ' entries', '#f0fdf4', '#0f6b4b'),
        statCard('Settlement', 'تصفیہ', settlementRate + '%', totalSettled + ' of ' + entries.length + ' settled', '#f4f1e6', '#3a4a3f'),
        statCard('Avg Amount', 'اوسط رقم', this.fmtPKR(avgTxn), totalPending + ' pending', '#eff6ff', '#3b82f6'),
      ),
      overdueAmount > 0 ? h('div', { style: { background: '#fef2f2', borderRadius: 14, padding: '14px 16px', border: '1px solid #fecaca' } },
        h('div', { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center' } },
          h('div', {},
            h('div', { style: { fontWeight: 800, fontSize: 13, color: '#b91c1c' } }, '⚠ Overdue Amount / واجب المعیاد'),
            h('div', { style: { fontSize: 11, color: '#9a6060', marginTop: 2 } }, overdueEntries.length + ' entries past due date'),
          ),
          h('div', { className: 'mono', style: { fontSize: 22, fontWeight: 800, color: '#b91c1c' } }, this.fmtPKR(overdueAmount)),
        ),
      ) : null,

      // ── Monthly Investment Report ────────────────────────────────
      investMonthKeys.length > 0 ? h('div', { style: { background: '#fdfcf8', borderRadius: 14, padding: '16px', border: '1px solid #ece8dc' } },
        // Header
        h('div', { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 12 } },
          h('div', {},
            h('div', { style: { fontWeight: 800, fontSize: 14, color: '#1a2b1f', display: 'flex', alignItems: 'center', gap: 6 } },
              '💰 Monthly Investment / ماہانہ سرمایہ کاری',
            ),
            h('div', { style: { fontSize: 11, color: '#7a7663', marginTop: 2 } },
              investMonthKeys.length + ' months · ' + investMonthKeys.reduce((s, k) => s + investMonths[k].entries, 0) + ' lending entries',
            ),
          ),
          h('button', {
            onClick: () => {
              const shopName = (this.state.settings || {}).shopName || (this.state.settings || {}).businessName || 'Udhar Book';
              let text = '💰 ' + shopName + ' — Monthly Investment Report\n';
              text += '📅 ' + new Date().toLocaleDateString('en-PK', { day: '2-digit', month: 'short', year: 'numeric' }) + '\n';
              text += '━━━━━━━━━━━━━━━━━━━\n';
              investMonthKeys.forEach(k => {
                const im = investMonths[k];
                const [y, m] = k.split('-');
                const label = new Date(Number(y), Number(m) - 1, 1).toLocaleDateString('en', { month: 'short', year: 'numeric' });
                const rate = im.invested > 0 ? Math.min(100, Math.round(im.recovered / im.invested * 100)) : 0;
                text += label + ': Invested ' + this.fmtPKR(im.invested) + ' | Recovered ' + this.fmtPKR(im.recovered) + ' | Outstanding ' + this.fmtPKR(im.outstanding) + ' (' + rate + '% recovered)\n';
              });
              text += '━━━━━━━━━━━━━━━━━━━\n';
              text += 'Total Invested: ' + this.fmtPKR(totalInvested) + '\n';
              text += 'Total Recovered: ' + this.fmtPKR(totalRecovered) + '\n';
              text += 'Total Outstanding: ' + this.fmtPKR(totalOutstanding) + '\n';
              if (navigator.clipboard) navigator.clipboard.writeText(text).then(() => alert('Investment report copied! / رپورٹ کاپی ہوگئی!'));
              else alert(text);
            },
            style: { padding: '5px 10px', borderRadius: 8, background: '#1a2b1f', color: '#fff', fontWeight: 700, fontSize: 11, border: 'none', cursor: 'pointer', flexShrink: 0 }
          }, '📋 Copy'),
        ),

        // Summary totals row
        h('div', { style: { display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 6, marginBottom: 14 } },
          h('div', { style: { background: '#fef2f2', borderRadius: 10, padding: '8px 10px', border: '1px solid #fecaca', borderLeft: '3px solid #b91c1c' } },
            h('div', { style: { fontSize: 9, fontWeight: 700, color: '#b91c1c', textTransform: 'uppercase' } }, 'Invested / دیا'),
            h('div', { className: 'mono', style: { fontSize: 13, fontWeight: 800, color: '#b91c1c', marginTop: 2 } }, this.fmtPKR(totalInvested)),
          ),
          h('div', { style: { background: '#f0fdf4', borderRadius: 10, padding: '8px 10px', border: '1px solid #bbf7d0', borderLeft: '3px solid #0f6b4b' } },
            h('div', { style: { fontSize: 9, fontWeight: 700, color: '#0f6b4b', textTransform: 'uppercase' } }, 'Recovered / واپس'),
            h('div', { className: 'mono', style: { fontSize: 13, fontWeight: 800, color: '#0f6b4b', marginTop: 2 } }, this.fmtPKR(totalRecovered)),
          ),
          h('div', { style: { background: '#fff7ed', borderRadius: 10, padding: '8px 10px', border: '1px solid #fed7aa', borderLeft: '3px solid #ea580c' } },
            h('div', { style: { fontSize: 9, fontWeight: 700, color: '#ea580c', textTransform: 'uppercase' } }, 'Outstanding / باقی'),
            h('div', { className: 'mono', style: { fontSize: 13, fontWeight: 800, color: '#ea580c', marginTop: 2 } }, this.fmtPKR(totalOutstanding)),
          ),
        ),

        // Per-month rows
        h('div', { style: { display: 'flex', flexDirection: 'column', gap: 10 } },
          investMonthKeys.map(k => {
            const im = investMonths[k];
            const [y, m] = k.split('-');
            const label = new Date(Number(y), Number(m) - 1, 1).toLocaleDateString('en', { month: 'short', year: '2-digit' });
            const outstanding = im.outstanding;
            const recoveryPct = im.invested > 0 ? Math.min(100, Math.round(im.recovered / im.invested * 100)) : (im.recovered > 0 ? 100 : 0);
            const barWidth = Math.max(2, im.invested / maxInvested * 100);
            const recoveredBarWidth = im.invested > 0 ? Math.min(100, Math.max(0, im.recovered / im.invested * 100)) : 0;
            return h('div', { key: k },
              // Month label row
              h('div', { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 } },
                h('div', { style: { display: 'flex', alignItems: 'center', gap: 8 } },
                  h('span', { style: { fontSize: 11, fontWeight: 800, color: '#3a4a3f', width: 48 } }, label),
                  h('span', { style: { fontSize: 10, color: '#7a7663' } }, im.entries + ' entries'),
                  recoveryPct >= 100
                    ? h('span', { style: { fontSize: 9, fontWeight: 700, background: '#dcfce7', color: '#15803d', padding: '1px 5px', borderRadius: 4 } }, '✓ Fully')
                    : recoveryPct > 0
                      ? h('span', { style: { fontSize: 9, fontWeight: 700, background: '#fef9c3', color: '#854d0e', padding: '1px 5px', borderRadius: 4 } }, recoveryPct + '%')
                      : h('span', { style: { fontSize: 9, fontWeight: 700, background: '#fee2e2', color: '#b91c1c', padding: '1px 5px', borderRadius: 4 } }, '0%'),
                ),
                h('div', { className: 'mono', style: { fontSize: 12, fontWeight: 800, color: '#b91c1c' } }, this.fmtPKR(im.invested)),
              ),
              // Progress bar: full track → pink invested → green recovered fill
              h('div', { style: { height: 10, borderRadius: 5, background: '#ece8dc', overflow: 'hidden', width: '100%' } },
                h('div', { style: { height: '100%', borderRadius: 5, background: '#fca5a5', width: barWidth + '%', transition: 'width .3s' } },
                  h('div', { style: { height: '100%', borderRadius: 5, background: '#0f6b4b', width: recoveredBarWidth + '%', transition: 'width .3s' } }),
                ),
              ),
              // Sub-row: recovered + outstanding
              h('div', { style: { display: 'flex', justifyContent: 'space-between', marginTop: 3 } },
                h('span', { style: { fontSize: 10, color: '#0f6b4b', fontWeight: 600 } }, '↩ ' + this.fmtPKR(im.recovered) + ' recovered'),
                outstanding > 0 ? h('span', { style: { fontSize: 10, color: '#ea580c', fontWeight: 600 } }, this.fmtPKR(outstanding) + ' pending') : null,
              ),
            );
          }),
        ),

        // Legend
        h('div', { style: { display: 'flex', gap: 16, marginTop: 12, paddingTop: 10, borderTop: '1px solid #ece8dc' } },
          h('div', { style: { display: 'flex', alignItems: 'center', gap: 4, fontSize: 10, color: '#7a7663' } },
            h('div', { style: { width: 10, height: 10, borderRadius: 2, background: '#fca5a5' } }),
            'Invested / سرمایہ',
          ),
          h('div', { style: { display: 'flex', alignItems: 'center', gap: 4, fontSize: 10, color: '#7a7663' } },
            h('div', { style: { width: 10, height: 10, borderRadius: 2, background: '#0f6b4b' } }),
            'Recovered / واپس',
          ),
          h('div', { style: { display: 'flex', alignItems: 'center', gap: 4, fontSize: 10, color: '#7a7663' } },
            h('div', { style: { width: 10, height: 10, borderRadius: 2, background: '#fca5a5', opacity: 0.4 } }),
            'Outstanding / باقی',
          ),
        ),
      ) : null,

      monthKeys.length > 0 ? h('div', { style: { background: '#fdfcf8', borderRadius: 14, padding: '16px', border: '1px solid #ece8dc' } },
        h('div', { style: { fontWeight: 800, fontSize: 14, color: '#1a2b1f', marginBottom: 4 } }, 'Monthly Trend / ماہانہ رجحان'),
        h('div', { style: { fontSize: 11, color: '#7a7663', marginBottom: 12 } }, 'Last ' + monthKeys.length + ' months'),
        h('div', { style: { display: 'flex', flexDirection: 'column', gap: 8 } },
          monthKeys.map(k => {
            const m = months[k];
            const label = new Date(k + '-01T00:00:00').toLocaleDateString('en', { month: 'short', year: '2-digit' });
            return h('div', { key: k },
              h('div', { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 3 } },
                h('span', { style: { fontSize: 11, fontWeight: 700, color: '#3a4a3f', width: 55 } }, label),
                h('span', { style: { fontSize: 10, color: '#7a7663' } }, m.count + ' txns'),
              ),
              h('div', { style: { display: 'flex', gap: 4, alignItems: 'center' } },
                h('div', { style: { flex: 1, display: 'flex', flexDirection: 'column', gap: 2 } },
                  h('div', { style: { height: 8, borderRadius: 4, background: '#b91c1c', width: Math.max(4, m.gave / maxAmount * 100) + '%', transition: 'width .3s' } }),
                  h('div', { style: { height: 8, borderRadius: 4, background: '#0f6b4b', width: Math.max(4, m.got / maxAmount * 100) + '%', transition: 'width .3s' } }),
                ),
                h('div', { style: { width: 65, textAlign: 'right', flexShrink: 0 } },
                  h('div', { className: 'mono', style: { fontSize: 9, color: '#b91c1c', fontWeight: 700 } }, this.fmtPKR(m.gave)),
                  h('div', { className: 'mono', style: { fontSize: 9, color: '#0f6b4b', fontWeight: 700 } }, this.fmtPKR(m.got)),
                ),
              ),
            );
          }),
        ),
        h('div', { style: { display: 'flex', gap: 16, marginTop: 10, paddingTop: 8, borderTop: '1px solid #ece8dc' } },
          h('div', { style: { display: 'flex', alignItems: 'center', gap: 4, fontSize: 10, color: '#7a7663' } },
            h('div', { style: { width: 10, height: 10, borderRadius: 2, background: '#b91c1c' } }),
            'Gave / دیا',
          ),
          h('div', { style: { display: 'flex', alignItems: 'center', gap: 4, fontSize: 10, color: '#7a7663' } },
            h('div', { style: { width: 10, height: 10, borderRadius: 2, background: '#0f6b4b' } }),
            'Got / لیا',
          ),
        ),
      ) : null,
      topDebtors.length > 0 ? h('div', { style: { background: '#fdfcf8', borderRadius: 14, padding: '16px', border: '1px solid #ece8dc' } },
        h('div', { style: { fontWeight: 800, fontSize: 14, color: '#b91c1c', marginBottom: 10 } }, 'Top Debtors / سب سے زیادہ مقروض'),
        topDebtors.map((p, i) => {
          const trust = this.getUdharTrust(p.name);
          return h('div', { key: p.name, onClick: () => this.setState({ udharPerson: p.name, udharTab: 'parties' }), style: { cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 10, padding: '8px 0', borderBottom: i < topDebtors.length - 1 ? '1px solid #ece8dc' : 'none' } },
            h('div', { style: { width: 22, height: 22, borderRadius: 6, background: '#fef2f2', color: '#b91c1c', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, fontSize: 11, flexShrink: 0 } }, i + 1),
            h('div', { style: { flex: 1, minWidth: 0 } },
              h('div', { style: { fontWeight: 700, fontSize: 13, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' } }, p.name),
              h('div', { style: { fontSize: 10, color: trust.color, fontWeight: 600, marginTop: 1 } }, trust.label + ' · ' + p.entries.length + ' entries'),
            ),
            h('div', { className: 'mono', style: { fontWeight: 800, fontSize: 14, color: '#b91c1c', flexShrink: 0 } }, this.fmtPKR(p.balance)),
          );
        }),
      ) : null,
      topCreditors.length > 0 ? h('div', { style: { background: '#fdfcf8', borderRadius: 14, padding: '16px', border: '1px solid #ece8dc' } },
        h('div', { style: { fontWeight: 800, fontSize: 14, color: '#0f6b4b', marginBottom: 10 } }, 'You Owe / آپ پر واجب'),
        topCreditors.map((p, i) => h('div', { key: p.name, onClick: () => this.setState({ udharPerson: p.name, udharTab: 'parties' }), style: { cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 10, padding: '8px 0', borderBottom: i < topCreditors.length - 1 ? '1px solid #ece8dc' : 'none' } },
          h('div', { style: { width: 22, height: 22, borderRadius: 6, background: '#f0fdf4', color: '#0f6b4b', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, fontSize: 11, flexShrink: 0 } }, i + 1),
          h('div', { style: { flex: 1, fontWeight: 700, fontSize: 13, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' } }, p.name),
          h('div', { className: 'mono', style: { fontWeight: 800, fontSize: 14, color: '#0f6b4b', flexShrink: 0 } }, this.fmtPKR(Math.abs(p.balance))),
        )),
      ) : null,
      h('div', { style: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 } },
        statCard('Total Parties', 'کل فریقین', parties.length, (parties.filter(p => p.balance > 0).length) + ' receivable, ' + (parties.filter(p => p.balance < 0).length) + ' payable', '#fdfcf8', '#3a4a3f'),
        statCard('Active', 'فعال', parties.filter(p => p.balance !== 0).length, parties.filter(p => p.balance === 0).length + ' settled', '#fdfcf8', '#3a4a3f'),
      ),
      h('div', { style: { display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 8, marginTop: 14 } },
        h('button', { onClick: () => this.exportUdharBook(), style: { padding: '12px', borderRadius: 12, background: '#1a2b1f', color: 'white', fontWeight: 700, fontSize: 12, border: 'none' } }, '📋 Copy'),
        h('button', { onClick: () => this.exportUdharCSV(), style: { padding: '12px', borderRadius: 12, background: '#334155', color: '#e2e8f0', fontWeight: 700, fontSize: 12, border: 'none' } }, '📊 CSV'),
        h('button', { onClick: () => this.shareUdharBookWhatsApp(), style: { padding: '12px', borderRadius: 12, background: '#25D366', color: 'white', fontWeight: 700, fontSize: 12, border: 'none' } }, '💬 Share'),
      ),
    );
  }

  renderUdharBook() {
    const h = this.h;
    if (this.state.invoiceView) return this.renderInvoiceView(this.state.invoiceView);
    const selectedPerson = this.state.udharPerson;
    if (selectedPerson) return this.renderUdharPersonDetail(selectedPerson);

    const parties = this._getUdharParties();
    const q = (this.state.udharSearch || '').toLowerCase();
    const sort = this.state.udharSort || 'recent';
    const filter = this.state.udharFilter || 'all';
    let filtered = q ? parties.filter(p => p.name.toLowerCase().includes(q)) : parties;
    if (filter === 'receivable') filtered = filtered.filter(p => p.balance > 0);
    else if (filter === 'payable') filtered = filtered.filter(p => p.balance < 0);
    else if (filter === 'settled') filtered = filtered.filter(p => p.balance === 0);
    const catFilter = this.state.udharCategoryFilter || '';
    if (catFilter) filtered = filtered.filter(p => { const m = this.getUdharMeta(p.name); return (m.category || '') === catFilter; });
    if (sort === 'balance') filtered.sort((a, b) => Math.abs(b.balance) - Math.abs(a.balance));
    else if (sort === 'recent') filtered.sort((a, b) => (b.latestMs || 0) - (a.latestMs || 0) || (b.lastDate || '').localeCompare(a.lastDate || ''));
    else if (sort === 'name') filtered.sort((a, b) => a.name.localeCompare(b.name));
    else filtered.sort((a, b) => { const rd = (b.latestMs || 0) - (a.latestMs || 0); if (rd !== 0) return rd; return b.entries.length - a.entries.length; });

    const totalReceivable = parties.reduce((s, p) => s + Math.max(0, p.balance), 0);
    const totalPayable = parties.reduce((s, p) => s + Math.max(0, -p.balance), 0);
    const receivableCount = parties.filter(p => p.balance > 0).length;
    const payableCount = parties.filter(p => p.balance < 0).length;

    const initials = (name) => name.split(' ').map(w => w[0]).slice(0, 2).join('').toUpperCase();
    const avatarColors = ['#b91c1c','#0f6b4b','#3b82f6','#a26a10','#7c3aed','#0891b2','#c2410c','#4338ca'];
    const getAvatarColor = (name) => avatarColors[Math.abs(name.split('').reduce((a, c) => a + c.charCodeAt(0), 0)) % avatarColors.length];

    const ub = { bg: '#f4f6f3', card: '#fff', cardAlt: '#f8faf7', border: '#e6eae5', borderLight: '#f0f2ee', text: '#16211c', textMid: '#3d4a44', muted: '#8b978f', mutedLight: '#9aa69f', accent: '#0f6b4f', red: '#c0392b', green: '#0f6b4f', sectionBg: '#eef1ec' };

    const filterTab = (label, ur, val, count, totalAmt) => h('button', { key: val, onClick: () => this.setState({ udharFilter: val }), style: { flex: 1, padding: '10px 4px', borderRadius: 10, fontSize: 12, fontWeight: 700, background: filter === val ? '#0f6b4f' : 'transparent', color: filter === val ? '#fff' : '#8b978f', border: 'none', transition: 'all .15s', position: 'relative' } },
      h('div', {}, label),
      h('div', { className: 'ur', style: { fontSize: 10, marginTop: 1 } }, ur),
      totalAmt > 0 ? h('div', { className: 'round', style: { fontSize: 10, marginTop: 2, fontWeight: 800, opacity: filter === val ? 1 : 0.7 } }, this.fmtPKR(totalAmt)) : null,
      count > 0 ? h('span', { style: { position: 'absolute', top: 4, right: 8, background: filter === val ? '#fff' : '#eef1ec', color: filter === val ? '#0f6b4f' : '#8b978f', fontSize: 9, fontWeight: 800, padding: '1px 5px', borderRadius: 10 } }, count) : null,
    );

    const sortBtn = (label, val) => h('button', { key: val, onClick: () => this.setState({ udharSort: val }), style: { padding: '5px 10px', borderRadius: 6, fontSize: 10, fontWeight: 600, background: sort === val ? '#0f6b4f' : 'transparent', color: sort === val ? '#fff' : '#8b978f', border: sort === val ? 'none' : '1px solid #d8ded9' } }, label);

    const today = this.todayStr();
    const thisMonth = today.substring(0, 7);
    const monthEntries = this.activeUdpiEntries().filter(u => u.date && u.date.startsWith(thisMonth));
    const monthGave = monthEntries.filter(u => u.direction === 'lent').reduce((s, u) => s + u.amount, 0);
    const monthGot = monthEntries.filter(u => u.direction === 'borrowed').reduce((s, u) => s + u.amount, 0);
    const overdueParties = parties.filter(p => p.overdueCount > 0);

    const udharTab = this.state.udharTab || 'parties';
    const tabBtn = (label, icon, val) => h('button', { key: val, onClick: () => this.setState({ udharTab: val }), style: { flex: 1, padding: '10px 6px', borderRadius: 10, fontSize: 12, fontWeight: 700, background: udharTab === val ? '#0f6b4f' : 'transparent', color: udharTab === val ? '#fff' : '#8b978f', border: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 5, transition: 'all .15s' } }, h('span', { style: { fontSize: 14 } }, icon), label);
    const pinnedNames = (this.state.settings || {}).udharPins || [];
    if (udharTab === 'parties') {
      const pinned = filtered.filter(p => pinnedNames.includes(p.name));
      const unpinned = filtered.filter(p => !pinnedNames.includes(p.name));
      filtered = [...pinned, ...unpinned];
    }

    return h('div', { style: { background: ub.card, padding: '0 0 150px' } },
      h('div', { style: { padding: '0' } },
      udharTab === 'activity' ? this.renderUdharActivity()
        : udharTab === 'reports' ? this.renderUdharReports()
        : udharTab === 'last24h' ? this.renderUdharLast24Hours()
        : h('div', {},
      overdueParties.length > 0 ? h('div', { style: { background: '#fff', padding: '12px 16px', borderBottom: '1px solid #e6eae5' } },
        h('div', { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 } },
          h('div', {},
            h('div', { style: { fontWeight: 700, fontSize: 13, color: '#c0392b' } }, '⚠ Overdue'),
            h('div', { style: { fontSize: 11, color: '#8b978f', marginTop: 2 } }, overdueParties.length + ' ' + (overdueParties.length === 1 ? 'person has' : 'people have') + ' overdue amounts'),
          ),
          h('button', { onClick: () => this.sendAutoReminders(), disabled: this.state.udharAutoSending, style: { padding: '6px 14px', borderRadius: 11, background: this.state.udharAutoSending ? '#d8ded9' : '#0f6b4f', color: 'white', fontWeight: 600, fontSize: 12, border: 'none', flexShrink: 0 } }, this.state.udharAutoSending ? '⏳ Sending...' : 'Remind All'),
        ),
        h('div', { style: { display: 'flex', flexDirection: 'column', gap: 4 } },
          overdueParties.slice(0, 3).map(p => h('div', { key: p.name, onClick: () => this.setState({ udharPerson: p.name }), style: { display: 'flex', alignItems: 'center', gap: 8, padding: '8px 10px', background: '#f4f1e6', borderRadius: 10, cursor: 'pointer', fontSize: 12 } },
            h('div', { style: { width: 28, height: 28, borderRadius: 8, background: getAvatarColor(p.name) + '18', color: getAvatarColor(p.name), display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, fontSize: 10, flexShrink: 0 } }, initials(p.name)),
            h('div', { style: { flex: 1, fontWeight: 600, color: '#16211c' } }, p.name),
            h('div', { className: 'round', style: { fontWeight: 700, color: '#c0392b', fontSize: 13 } }, this.fmtPKR(p.balance)),
          )),
        ),
      ) : null,
      h('div', { style: { display: 'flex', background: '#eef1ec', borderRadius: 12, padding: 3, margin: '0 16px 12px', gap: 2 } },
        filterTab('All', 'سب', 'all', parties.length, 0),
        filterTab("You'll Get", 'وصولی', 'receivable', receivableCount, totalReceivable),
        filterTab("You'll Give", 'ادائیگی', 'payable', payableCount, totalPayable),
        filterTab('Settled', 'برابر', 'settled', parties.filter(p => p.balance === 0).length, 0),
      ),
      h('div', { style: { display: 'flex', gap: 8, margin: '0 16px 12px', alignItems: 'center' } },
        h('div', { style: { flex: 1, position: 'relative' } },
          h('span', { style: { position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', fontSize: 14, color: '#9aa69f', pointerEvents: 'none' } }, '🔍'),
          h('input', { type: 'text', value: this.state.udharSearch || '', onChange: e => this.setState({ udharSearch: e.target.value }), placeholder: 'Search by name...', style: { width: '100%', border: '1.5px solid #d8ded9', borderRadius: 12, padding: '10px 14px 10px 36px', fontSize: 13, background: '#fff', color: '#16211c', outline: 'none' } }),
        ),
        sortBtn('Balance', 'balance'),
        sortBtn('Recent', 'recent'),
        sortBtn('A-Z', 'name'),
      ),
      h('div', { style: { display: 'flex', gap: 5, margin: '0 16px 12px', flexWrap: 'wrap' } },
        ...['', 'business', 'personal', 'family', 'emergency'].map(cat => {
          const labels = { '': '🏷 All', business: '💼 Biz', personal: '👤 Per', family: '👨‍👩‍👧 Fam', emergency: '🚨 Urg' };
          const active = catFilter === cat;
          return h('button', { key: cat, onClick: () => this.setState({ udharCategoryFilter: cat }), style: { padding: '4px 10px', borderRadius: 8, fontSize: 10, fontWeight: 600, background: active ? '#0f6b4f15' : 'transparent', color: active ? '#0f6b4f' : '#8b978f', border: '1px solid ' + (active ? '#0f6b4f44' : '#d8ded9') } }, labels[cat]);
        }),
      ),
      filtered.length === 0
        ? h('div', { style: { textAlign: 'center', padding: '40px 20px', color: '#8b978f' } },
            parties.length === 0
              ? h('div', { style: { padding: '20px 0' } },
                  h('div', { style: { width: 80, height: 80, borderRadius: 22, background: '#eef3ef', margin: '0 auto 16px', display: 'flex', alignItems: 'center', justifyContent: 'center' } },
                    h('div', { style: { fontSize: 40 } }, '📖'),
                  ),
                  h('div', { style: { fontWeight: 700, fontSize: 18, color: '#16211c', marginBottom: 4 } }, 'Your Udhar Book is empty'),
                  h('div', { style: { fontSize: 13, color: '#8b978f', marginBottom: 20 } }, 'Start by recording your first transaction'),
                  h('button', { onClick: () => { this.openUdpiModal(); setTimeout(() => this.setState({ udpiModal: { ...this.state.udpiModal, direction: 'lent' } }), 50); }, style: { padding: '14px 28px', borderRadius: 14, background: '#0f6b4f', color: 'white', fontWeight: 700, fontSize: 15, border: 'none', cursor: 'pointer' } }, '+ Record First Entry'),
                )
              : h('div', {},
                  h('div', { style: { fontSize: 14, fontWeight: 600, color: '#16211c' } }, 'No matching records'),
                  h('div', { style: { fontSize: 13, color: '#8b978f' } }, 'Try a different search'),
                ),
          )
        : h('div', { style: { } },
          filtered.map(p => {
            const isReceivable = p.balance > 0;
            const isPayable = p.balance < 0;
            const daysAgo = p.lastDate ? Math.round((new Date(this.todayStr()) - new Date(p.lastDate)) / 86400000) : null;
            const daysLabel = daysAgo === 0 ? 'today' : daysAgo === 1 ? 'yesterday' : daysAgo !== null ? daysAgo + 'd ago' : '';
            const act = p.latestAction;
            let actionSnippet = '';
            if (act) {
              const isGot = act.type === 'got';
              const aDays = act.date ? Math.round((new Date(this.todayStr()) - new Date(act.date)) / 86400000) : null;
              const aLabel = aDays === 0 ? 'today' : aDays === 1 ? 'yesterday' : (aDays !== null && aDays > 0 ? aDays + 'd ago' : (act.date || ''));
              actionSnippet = (isGot ? 'Got ' : 'Gave ') + this.fmtPKR(act.amount) + ' · ' + aLabel;
            }
            const payDaysAgo = p.lastPaymentDate ? Math.round((new Date(this.todayStr()) - new Date(p.lastPaymentDate)) / 86400000) : null;
            const paymentLabel = p.balance > 0 ? (payDaysAgo !== null ? 'Last payment: ' + (payDaysAgo === 0 ? 'today' : payDaysAgo === 1 ? 'yesterday' : payDaysAgo + 'd ago') : 'No payment recorded') : '';
            const paymentWarning = p.balance > 0 && (payDaysAgo === null || payDaysAgo > 30);
            const ac = getAvatarColor(p.name);
            const hasOverdue = p.overdueCount > 0;
            const isPinned = this.isUdharPinned(p.name);
            const meta = this.getUdharMeta(p.name);
            return h('div', { key: p.name, onClick: () => this.setState({ udharPerson: p.name }), style: { display: 'flex', alignItems: 'center', gap: 9, padding: '8px 14px', borderBottom: '1px solid #f0f2ee', cursor: 'pointer', background: '#fff' } },
              h('div', { style: { width: 32, height: 32, borderRadius: 10, background: ac + '18', color: ac, display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, fontSize: 11.5, flexShrink: 0 } }, initials(p.name)),
              h('div', { style: { flex: 1, minWidth: 0 } },
                h('div', { style: { fontSize: 13, fontWeight: 600, color: '#16211c', lineHeight: 1.25 } },
                  isPinned ? '📌 ' : '',
                  p.name,
                ),
                h('div', { style: { fontSize: 10.5, fontWeight: 500, color: hasOverdue ? '#c0392b' : paymentWarning ? '#b45309' : '#9aa69f', marginTop: 1 } },
                  hasOverdue ? '⚠ Overdue · ' : paymentWarning ? '⚠ ' : '',
                  actionSnippet || paymentLabel || daysLabel || (p.entries.length + (p.entries.length === 1 ? ' entry' : ' entries')),
                ),
              ),
              h('div', { style: { textAlign: 'right', flexShrink: 0, display: 'flex', alignItems: 'center', gap: 6 } },
                p.balance !== 0
                  ? h('div', {},
                      h('div', { className: 'round', style: { fontSize: 13, fontWeight: 800, color: isReceivable ? '#c0392b' : '#0f6b4f', lineHeight: 1.25 } }, this.fmtPKR(Math.abs(p.balance))),
                      h('div', { style: { fontSize: 9.5, fontWeight: 600, color: '#9aa69f', marginTop: 1 } }, isReceivable ? 'you gave' : 'you got'),
                    )
                  : h('div', { style: { fontSize: 12, fontWeight: 600, color: '#0f6b4f' } }, '✓ Clear'),
                h('button', { onClick: (e) => { e.stopPropagation(); this.deleteAllUdpiForPerson(p.name); }, style: { padding: '5px', borderRadius: 7, background: '#fef2f2', color: '#c0392b', border: 'none', cursor: 'pointer', fontSize: 10, lineHeight: 1, flexShrink: 0 } }, '✕'),
              ),
            );
          }),
        ),
      ),
      ),
    );
  }

  renderUdharPersonDetail(personName) {
    const h = this.h;
    const entries = this.activeUdpiEntries().filter(u => u.person.trim().toLowerCase() === personName.toLowerCase());
    entries.sort((a, b) => (b.date || '').localeCompare(a.date || ''));
    const accs = this.getAccounts();

    let lent = 0, borrowed = 0, totalEntries = entries.length;
    entries.forEach(u => {
      if (u.direction === 'lent' && !u.returned) lent += u.amount;
      else if (u.direction === 'borrowed' && !u.returned) borrowed += u.amount;
    });
    const balance = lent - borrowed;
    const isReceivable = balance > 0;

    const phone = (() => {
      const c = (this.state.customers || []).find(x => x.name.toLowerCase() === personName.toLowerCase());
      return c ? c.phone : null;
    })();

    const waMsg = encodeURIComponent(
      'السلام وعلیکم ' + personName + '! 🙏\n\n' +
      (this.state.settings.shopName || 'Shop') + ' کی طرف سے یاد دہانی:\n\n' +
      '💰 بقایا رقم: ' + this.fmtPKR(Math.abs(balance)) + '\n' +
      (isReceivable ? '📌 آپ کے ذمے ہے\n' : '📌 ہمارے ذمے ہے\n') +
      '\nبراہ کرم جلد ادائیگی کریں۔\nشکریہ 🙏'
    );

    const avatarColors = ['#b91c1c','#0f6b4b','#3b82f6','#a26a10','#7c3aed','#0891b2','#c2410c','#4338ca'];
    const ac = avatarColors[Math.abs(personName.split('').reduce((a, c) => a + c.charCodeAt(0), 0)) % avatarColors.length];
    const initials = personName.split(' ').map(w => w[0]).slice(0, 2).join('').toUpperCase();

    let runBal = 0;
    const trust = this.getUdharTrust(personName);
    const meta = this.getUdharMeta(personName);
    const isPinned = this.isUdharPinned(personName);
    const creditLimit = meta.creditLimit || 0;
    const overLimit = creditLimit > 0 && balance > creditLimit;
    const totalGaveAll = entries.filter(u => u.direction === 'lent').reduce((s, u) => s + u.amount, 0);
    const totalGotAll = entries.filter(u => u.direction === 'borrowed').reduce((s, u) => s + u.amount, 0);
    const settledCount = entries.filter(u => u.returned).length;
    const avgAmount = totalEntries > 0 ? Math.round(entries.reduce((s, u) => s + u.amount, 0) / totalEntries) : 0;
    const firstDate = entries.length > 0 ? entries[entries.length - 1].date : null;

    return h('div', { style: { width: '100%', background: '#f4f6f3', padding: '0 0 150px', minHeight: '100vh' } },
      h('div', { style: { background: 'linear-gradient(135deg, #eef1ec 0%, #f4f6f3 100%)', padding: '18px 18px 14px', borderBottom: '1px solid #e6eae5' } },
        h('div', { style: { display: 'flex', alignItems: 'center', gap: 10, marginBottom: 0 } },
          h('button', { onClick: () => this.setState({ udharPerson: null }), style: { padding: '8px 12px', borderRadius: 10, background: '#e6eae5', fontWeight: 700, fontSize: 16, color: '#16211c' } }, '‹'),
          h('div', { style: { width: 48, height: 48, borderRadius: 14, background: ac + '18', color: ac, display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, fontSize: 18, flexShrink: 0 } }, initials),
          h('div', { style: { flex: 1, minWidth: 0 } },
            h('div', { style: { display: 'flex', alignItems: 'center', gap: 5 } },
              isPinned ? h('span', { style: { fontSize: 11 } }, '📌') : null,
              h('span', { style: { fontWeight: 800, fontSize: 17, color: '#16211c', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' } }, personName),
            ),
            h('div', { style: { fontSize: 11, color: '#8b978f', marginTop: 1 } }, totalEntries + ' entries' + (phone ? ' · ' + phone : '')),
            trust.score > 0 ? h('div', { style: { display: 'flex', alignItems: 'center', gap: 4, marginTop: 3 } },
              h('span', { style: { fontSize: 10, color: trust.color, fontWeight: 700 } }, '★'.repeat(Math.min(trust.score, 5))),
              h('span', { style: { fontSize: 10, color: trust.color, fontWeight: 600 } }, ' ' + trust.label),
              trust.rate !== undefined ? h('span', { style: { fontSize: 9, color: '#8b978f' } }, ' · ' + trust.rate + '% settled') : null,
            ) : null,
          ),
        ),
      ),
      h('div', { style: { padding: '12px 14px 0' } },
      h('div', { style: { display: 'flex', gap: 5, marginBottom: 12, flexWrap: 'wrap' } },
        h('button', { onClick: () => this.toggleUdharPin(personName), style: { padding: '5px 10px', borderRadius: 8, background: isPinned ? '#fef3c7' : '#e6eae5', color: isPinned ? '#b45309' : '#8b978f', fontSize: 10, fontWeight: 700, border: 'none' } }, isPinned ? '📌 Unpin' : '📌 Pin'),
        phone ? h('a', { href: 'https://wa.me/' + this._waPhone(phone) + '?text=' + waMsg, target: '_blank', style: { padding: '5px 10px', borderRadius: 8, background: '#25D366', color: 'white', fontWeight: 700, fontSize: 10, textDecoration: 'none' } }, '💬 Manual') : h('button', { onClick: () => this.remindViaWhatsApp(personName), style: { padding: '5px 10px', borderRadius: 8, background: '#25D366', color: 'white', fontWeight: 700, fontSize: 10, border: 'none' } }, '💬 Manual'),
        h('button', { onClick: () => this.sendSingleReminder(personName), disabled: this.state.udharAutoSending, style: { padding: '5px 10px', borderRadius: 8, background: this.state.udharAutoSending ? '#e6eae5' : '#0f6b4f', color: this.state.udharAutoSending ? '#8b978f' : 'white', fontWeight: 700, fontSize: 10, border: 'none' } }, this.state.udharAutoSending ? '⏳...' : '🤖 Auto'),
        h('button', { onClick: () => this.openStatementModal(personName), style: { padding: '5px 10px', borderRadius: 8, background: '#e6eae5', color: '#16211c', fontWeight: 700, fontSize: 10, border: 'none', cursor: 'pointer' } }, '📋 Statement'),
        h('button', { onClick: () => this.printUdharStatement(personName), style: { padding: '5px 10px', borderRadius: 8, background: '#e6eae5', color: '#16211c', fontWeight: 700, fontSize: 10, border: 'none', cursor: 'pointer' } }, '🖨 PDF'),
        h('button', { onClick: () => this.openStatementModal(personName), style: { padding: '5px 10px', borderRadius: 8, background: '#e8f5e9', color: '#0f6b4f', fontWeight: 700, fontSize: 10, border: 'none', cursor: 'pointer' } }, '💬 Share'),
        h('button', { onClick: () => this.deleteAllUdpiForPerson(personName), style: { padding: '5px 10px', borderRadius: 8, background: '#fef2f2', color: '#c0392b', fontWeight: 700, fontSize: 10, border: 'none' } }, '🗑 Delete All'),
        h('button', { onClick: () => this.setUdharReminder(personName), style: { padding: '5px 10px', borderRadius: 8, background: meta.reminderDate ? '#fef3c7' : '#e6eae5', color: meta.reminderDate ? '#b45309' : '#8b978f', fontWeight: 700, fontSize: 10, border: 'none' } }, meta.reminderDate ? '⏰ ' + meta.reminderDate : '⏰ Reminder'),
        h('button', { onClick: () => {
          const cats = ['business', 'personal', 'family'];
          const cur = meta.category || '';
          const next = cats[(cats.indexOf(cur) + 1) % (cats.length + 1)] || '';
          this.setUdharMeta(personName, 'category', next);
        }, style: { padding: '5px 10px', borderRadius: 8, background: meta.category === 'business' ? '#dbeafe' : meta.category === 'family' ? '#ede9fe' : meta.category === 'personal' ? '#cffafe' : '#e6eae5', color: meta.category === 'business' ? '#2563eb' : meta.category === 'family' ? '#7c3aed' : meta.category === 'personal' ? '#0891b2' : '#8b978f', fontSize: 10, fontWeight: 700, border: 'none' } }, meta.category ? (meta.category === 'business' ? '💼 Business' : meta.category === 'family' ? '👨‍👩‍👧 Family' : '👤 Personal') : '🏷 Category'),
        h('button', { onClick: () => {
          const v = prompt('Set credit limit for ' + personName + '\nCurrent: ' + (creditLimit ? this.fmtPKR(creditLimit) : 'None') + '\n\nEnter amount (0 to remove):');
          if (v !== null) this.setUdharMeta(personName, 'creditLimit', Math.max(0, parseInt(v) || 0));
        }, style: { padding: '5px 10px', borderRadius: 8, background: overLimit ? '#fef3c7' : '#e6eae5', color: overLimit ? '#b45309' : '#8b978f', fontSize: 10, fontWeight: 700, border: 'none' } }, creditLimit ? '💳 Limit: ' + this.fmtPKR(creditLimit) : '💳 Set Limit'),
      ),
      h('div', { style: { background: balance > 0 ? '#fef2f2' : balance < 0 ? '#f0fdf4' : '#f4f1e6', borderRadius: 18, padding: '20px', textAlign: 'center', marginBottom: 14, borderLeft: '5px solid ' + (balance > 0 ? '#b91c1c' : balance < 0 ? '#0f6b4b' : '#7a7663') } },
        h('div', { style: { fontSize: 11, fontWeight: 700, color: balance > 0 ? '#b91c1c' : balance < 0 ? '#0f6b4b' : '#7a7663', textTransform: 'uppercase', letterSpacing: '0.08em' } }, balance > 0 ? 'You will get / آپ کو ملیں گے' : balance < 0 ? 'You will give / آپ نے دینے ہیں' : 'All clear / برابر ✓'),
        h('div', { className: 'round', style: { fontSize: 36, fontWeight: 800, color: balance > 0 ? '#b91c1c' : balance < 0 ? '#0f6b4b' : '#0f6b4b', marginTop: 6 } }, this.fmtPKR(Math.abs(balance))),
        h('div', { style: { display: 'flex', justifyContent: 'center', gap: 20, marginTop: 10, fontSize: 12, color: '#7a7663' } },
          h('span', {}, '↑ Gave: ', h('strong', { style: { color: '#b91c1c' } }, this.fmtPKR(lent))),
          h('span', {}, '↓ Got: ', h('strong', { style: { color: '#0f6b4b' } }, this.fmtPKR(borrowed))),
        ),
      ),
      balance > 0 ? (() => {
        const firstLent = entries.filter(u => u.direction === 'lent' && !u.returned).sort((a, b) => (a.date || '').localeCompare(b.date || ''))[0];
        return firstLent ? h('button', { onClick: () => this.markUdpiReturned(firstLent.id), style: { width: '100%', padding: '13px', borderRadius: 14, background: '#0f6b4b', color: 'white', fontWeight: 800, fontSize: 15, border: 'none', marginBottom: 14, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 } },
          '💰 Got Payment',
          h('span', { style: { fontSize: 12, fontWeight: 500, opacity: 0.85 } }, '/ ادائیگی ملی'),
        ) : null;
      })() : null,
      overLimit ? h('div', { style: { background: '#fef3c7', borderRadius: 12, padding: '10px 14px', marginBottom: 10, border: '1px solid #fcd34d', display: 'flex', alignItems: 'center', gap: 8 } },
        h('span', { style: { fontSize: 16 } }, '⚠️'),
        h('div', { style: { flex: 1 } },
          h('div', { style: { fontWeight: 700, fontSize: 12, color: '#b45309' } }, 'Credit limit exceeded!'),
          h('div', { style: { fontSize: 11, color: '#8b978f' } }, 'Limit: ' + this.fmtPKR(creditLimit) + ' · Over by ' + this.fmtPKR(balance - creditLimit)),
        ),
      ) : null,
      h('div', { style: { display: 'grid', gridTemplateColumns: '1fr 1fr 1fr 1fr', gap: 6, marginBottom: 12 } },
        h('div', { style: { background: '#fff', borderRadius: 10, padding: '8px 6px', textAlign: 'center', border: '1px solid #e6eae5' } },
          h('div', { className: 'round', style: { fontSize: 14, fontWeight: 800, color: '#c0392b' } }, this.fmtPKR(totalGaveAll)),
          h('div', { style: { fontSize: 8, color: '#8b978f', fontWeight: 600, marginTop: 2, textTransform: 'uppercase' } }, 'Total Gave'),
        ),
        h('div', { style: { background: '#fff', borderRadius: 10, padding: '8px 6px', textAlign: 'center', border: '1px solid #e6eae5' } },
          h('div', { className: 'round', style: { fontSize: 14, fontWeight: 800, color: '#0f6b4f' } }, this.fmtPKR(totalGotAll)),
          h('div', { style: { fontSize: 8, color: '#8b978f', fontWeight: 600, marginTop: 2, textTransform: 'uppercase' } }, 'Total Got'),
        ),
        h('div', { style: { background: '#fff', borderRadius: 10, padding: '8px 6px', textAlign: 'center', border: '1px solid #e6eae5' } },
          h('div', { className: 'mono', style: { fontSize: 14, fontWeight: 800, color: '#16211c' } }, settledCount + '/' + totalEntries),
          h('div', { style: { fontSize: 8, color: '#8b978f', fontWeight: 600, marginTop: 2, textTransform: 'uppercase' } }, 'Settled'),
        ),
        h('div', { style: { background: '#fff', borderRadius: 10, padding: '8px 6px', textAlign: 'center', border: '1px solid #e6eae5' } },
          h('div', { className: 'round', style: { fontSize: 14, fontWeight: 800, color: '#16211c' } }, this.fmtPKR(avgAmount)),
          h('div', { style: { fontSize: 8, color: '#8b978f', fontWeight: 600, marginTop: 2, textTransform: 'uppercase' } }, 'Avg Txn'),
        ),
      ),
      firstDate ? h('div', { style: { fontSize: 11, color: '#8b978f', marginBottom: 12, textAlign: 'center' } },
        'Since ' + new Date(firstDate + 'T00:00:00').toLocaleDateString('en', { day: '2-digit', month: 'short', year: 'numeric' }),
      ) : null,
      h('div', { style: { display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 8, marginBottom: 8 } },
        h('button', { onClick: () => { this.openUdpiModal(null, personName); setTimeout(() => this.setState({ udpiModal: { ...this.state.udpiModal, direction: 'lent' } }), 50); }, style: { padding: '12px 8px', borderRadius: 12, background: '#c0392b', color: 'white', fontWeight: 700, fontSize: 13, border: 'none' } }, '↑ Gave'),
        h('button', { onClick: () => { this.openUdpiModal(null, personName); setTimeout(() => this.setState({ udpiModal: { ...this.state.udpiModal, direction: 'borrowed' } }), 50); }, style: { padding: '12px 8px', borderRadius: 12, background: '#0f6b4f', color: 'white', fontWeight: 700, fontSize: 13, border: 'none' } }, '↓ Got'),
        h('button', { onClick: () => this.openInvoiceModal(personName), style: { padding: '12px 8px', borderRadius: 12, background: '#e6eae5', color: '#16211c', fontWeight: 700, fontSize: 13, border: 'none' } }, '📄 Bill'),
      ),
      h('div', { style: { display: 'flex', gap: 5, marginBottom: 14, flexWrap: 'wrap' } },
        entries.some(u => !u.returned) ? h('button', { onClick: () => this.bulkSettle(personName), style: { padding: '6px 12px', borderRadius: 8, background: '#e8f5e9', color: '#0f6b4f', fontWeight: 700, fontSize: 11, border: '1px solid #c8e6c9' } }, '✓ Settle All') : null,
        balance > 0 ? h('button', { onClick: () => this.calcUdharInterest(personName), style: { padding: '6px 12px', borderRadius: 8, background: '#fef3c7', color: '#b45309', fontWeight: 700, fontSize: 11, border: '1px solid #fcd34d' } }, '📊 Interest') : null,
        h('button', { onClick: () => {
          const current = meta.notes || '';
          const v = prompt('Notes for ' + personName + ':\n' + personName + ' کے بارے میں نوٹس:', current);
          if (v !== null) this.setUdharMeta(personName, 'notes', v);
        }, style: { padding: '6px 12px', borderRadius: 8, background: meta.notes ? '#dbeafe' : '#e6eae5', color: meta.notes ? '#2563eb' : '#8b978f', fontWeight: 700, fontSize: 11, border: meta.notes ? '1px solid #93c5fd' : '1px solid #e6eae5' } }, meta.notes ? '📝 Notes ✓' : '📝 Add Note'),
      ),
      meta.notes ? h('div', { style: { background: '#dbeafe', borderRadius: 10, padding: '8px 12px', marginBottom: 12, border: '1px solid #93c5fd', fontSize: 12, color: '#2563eb', lineHeight: 1.5 } },
        h('span', { style: { fontWeight: 700 } }, '📝 '),
        meta.notes,
      ) : null,
      meta.reminderDate ? h('div', { style: { background: meta.reminderDate <= this.todayStr() ? '#fef2f2' : '#fef3c7', borderRadius: 10, padding: '8px 12px', marginBottom: 10, border: '1px solid ' + (meta.reminderDate <= this.todayStr() ? '#fecaca' : '#fcd34d'), display: 'flex', alignItems: 'center', gap: 8 } },
        h('span', { style: { fontSize: 16 } }, meta.reminderDate <= this.todayStr() ? '🔔' : '⏰'),
        h('div', { style: { flex: 1 } },
          h('div', { style: { fontWeight: 700, fontSize: 11, color: meta.reminderDate <= this.todayStr() ? '#c0392b' : '#b45309' } }, meta.reminderDate <= this.todayStr() ? 'Reminder Due Today!' : 'Reminder on ' + meta.reminderDate),
          h('div', { className: 'ur', style: { fontSize: 10, color: '#8b978f' } }, meta.reminderDate <= this.todayStr() ? 'یاد دہانی آج ہے!' : 'یاد دہانی ' + meta.reminderDate + ' کو'),
        ),
        h('button', { onClick: () => { this.setUdharMeta(personName, 'reminderDate', ''); }, style: { padding: '4px 8px', borderRadius: 6, background: '#e6eae5', border: 'none', fontSize: 10, fontWeight: 600, color: '#8b978f' } }, '✕ Clear'),
      ) : null,
      (() => {
        const sorted = [...entries].sort((a, b) => a.date > b.date ? 1 : -1);
        if (sorted.length < 2) return null;
        let rb = 0;
        const points = sorted.map(u => {
          const amt = u.amount - (u.returnedAmount || 0);
          if (u.direction === 'lent') rb += amt; else rb -= amt;
          return { date: u.date, bal: rb };
        });
        const maxB = Math.max(...points.map(p => Math.abs(p.bal)), 1);
        const w = 100;
        const h2 = 40;
        const mid = h2 / 2;
        const step = w / Math.max(points.length - 1, 1);
        const pts = points.map((p, i) => (i * step).toFixed(1) + ',' + (mid - (p.bal / maxB) * (mid - 4)).toFixed(1));
        return h('div', { style: { marginBottom: 12, background: '#fff', borderRadius: 10, padding: '8px 12px', border: '1px solid #e6eae5' } },
          h('div', { style: { fontSize: 10, fontWeight: 700, color: '#8b978f', marginBottom: 4, textTransform: 'uppercase' } }, 'Balance Trend / بقایا رجحان'),
          h('svg', { viewBox: '0 0 ' + w + ' ' + h2, style: { width: '100%', height: 50 }, preserveAspectRatio: 'none' },
            h('line', { x1: 0, y1: mid, x2: w, y2: mid, stroke: '#e6eae5', strokeWidth: 0.5 }),
            h('polyline', { fill: 'none', stroke: points[points.length - 1].bal >= 0 ? '#c0392b' : '#0f6b4f', strokeWidth: 1.5, points: pts.join(' ') }),
            h('circle', { cx: (points.length - 1) * step, cy: mid - (points[points.length - 1].bal / maxB) * (mid - 4), r: 2, fill: points[points.length - 1].bal >= 0 ? '#c0392b' : '#0f6b4f' }),
          ),
          h('div', { style: { display: 'flex', justifyContent: 'space-between', fontSize: 9, color: '#9aa69f', marginTop: 2 } },
            h('span', null, points[0].date),
            h('span', null, points[points.length - 1].date),
          ),
        );
      })(),
      h('div', { style: { display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', marginBottom: 10 } },
        h('div', { style: { fontSize: 15, fontWeight: 700, color: '#16211c' } }, 'Transactions'),
        h('div', { className: 'ur', style: { fontSize: 12, color: '#8b978f' } }, 'لین دین'),
      ),
      h('div', { style: { display: 'flex', gap: 6, marginBottom: 8, alignItems: 'center' } },
        h('input', { type: 'date', value: this.state.udharDateFrom || '', onChange: e => this.setState({ udharDateFrom: e.target.value }), style: { flex: 1, padding: '6px 8px', borderRadius: 8, border: '1px solid #e6eae5', fontSize: 11, background: '#fff', color: '#16211c', outline: 'none' }, placeholder: 'From' }),
        h('span', { style: { fontSize: 11, color: '#8b978f' } }, '→'),
        h('input', { type: 'date', value: this.state.udharDateTo || '', onChange: e => this.setState({ udharDateTo: e.target.value }), style: { flex: 1, padding: '6px 8px', borderRadius: 8, border: '1px solid #e6eae5', fontSize: 11, background: '#fff', color: '#16211c', outline: 'none' }, placeholder: 'To' }),
        (this.state.udharDateFrom || this.state.udharDateTo) ? h('button', { onClick: () => this.setState({ udharDateFrom: '', udharDateTo: '' }), style: { padding: '6px 8px', borderRadius: 8, background: '#fef2f2', color: '#c0392b', fontSize: 10, fontWeight: 700, border: 'none', flexShrink: 0 } }, '✕') : null,
      ),
      (() => {
        let filteredEntries = entries;
        if (this.state.udharDateFrom) filteredEntries = filteredEntries.filter(u => u.date >= this.state.udharDateFrom);
        if (this.state.udharDateTo) filteredEntries = filteredEntries.filter(u => u.date <= this.state.udharDateTo);
        return filteredEntries.length === 0
        ? h('div', { style: { textAlign: 'center', padding: 30, color: '#8b978f' } }, 'No entries' + ((this.state.udharDateFrom || this.state.udharDateTo) ? ' in this date range' : ' yet'))
        : h('div', { style: { display: 'flex', flexDirection: 'column', gap: 4 } },
          filteredEntries.slice().reverse().map((u, idx) => {
            const isLent = u.direction === 'lent';
            if (!u.returned) runBal += isLent ? u.amount : -u.amount;
            const acc = accs.find(a => a.id === u.accountId);
            const today = this.todayStr();
            const isOverdue = u.dueDate && !u.returned && u.dueDate < today;
            const hasPartial = (u.returnedAmount || 0) > 0 && !u.returned;
            const remaining = u.amount - (u.returnedAmount || 0);
            const partials = u.partialReturns || [];
            return h('div', { key: u.id, style: { display: 'flex', flexDirection: 'column', gap: 2 } },
              h('div', { style: { display: 'flex', alignItems: 'center', gap: 10, padding: '12px 14px', background: isOverdue ? '#fef2f2' : '#fff', borderRadius: 12, border: '1px solid ' + (isOverdue ? '#fecaca' : '#e6eae5'), borderLeft: '4px solid ' + (isLent ? '#c0392b' : '#0f6b4f') } },
                h('div', { style: { width: 32, height: 32, borderRadius: 8, background: isLent ? '#fef2f2' : '#f0fdf4', color: isLent ? '#c0392b' : '#0f6b4f', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, fontSize: 14, flexShrink: 0 } }, isLent ? '↑' : '↓'),
                h('div', { style: { flex: 1, minWidth: 0 } },
                  h('div', { style: { fontSize: 13, fontWeight: 600, color: '#16211c' } }, u.note || (isLent ? 'Gave / دیا' : 'Got / لیا')),
                  h('div', { style: { display: 'flex', alignItems: 'center', gap: 4, fontSize: 11, color: '#8b978f', marginTop: 2, flexWrap: 'wrap' } },
                    new Date(u.date + 'T00:00:00').toLocaleDateString('en', { day: '2-digit', month: 'short', year: 'numeric' }) + (this._entryTime(u) ? ' ' + this._entryTime(u) : ''),
                    acc ? ' · ' + acc.emoji + ' ' + acc.name : '',
                    u.category ? h('span', { style: { fontSize: 9, fontWeight: 600, color: u.category === 'business' ? '#2563eb' : u.category === 'family' ? '#7c3aed' : u.category === 'emergency' ? '#b45309' : '#0891b2', background: u.category === 'business' ? '#dbeafe' : u.category === 'family' ? '#ede9fe' : u.category === 'emergency' ? '#fef3c7' : '#cffafe', padding: '1px 5px', borderRadius: 4 } }, u.category === 'business' ? '💼' : u.category === 'family' ? '👨‍👩‍👧' : u.category === 'emergency' ? '🚨' : '👤') : null,
                    u.photo ? h('span', { style: { fontSize: 9, fontWeight: 600, color: '#8b978f' } }, '📷') : null,
                  ),
                  u.dueDate ? h('div', { style: { fontSize: 10, marginTop: 3, color: isOverdue ? '#c0392b' : '#8b978f', fontWeight: isOverdue ? 700 : 400 } },
                    (isOverdue ? '⚠ OVERDUE · ' : '📅 Due: ') + new Date(u.dueDate + 'T00:00:00').toLocaleDateString('en', { day: '2-digit', month: 'short', year: 'numeric' })
                  ) : null,
                  hasPartial ? h('div', { style: { fontSize: 10, marginTop: 3, color: '#b45309', fontWeight: 600 } },
                    '⟳ Settled: ' + this.fmtPKR(u.returnedAmount) + ' of ' + this.fmtPKR(u.amount) + ' · Left: ' + this.fmtPKR(remaining)
                  ) : null,
                ),
                h('div', { style: { textAlign: 'right', flexShrink: 0 } },
                  h('div', { className: 'round', style: { fontWeight: 800, fontSize: 13, color: isLent ? '#c0392b' : '#0f6b4f' } }, (isLent ? '-' : '+') + this.fmtPKR(u.amount)),
                  u.returned ? h('div', { style: { fontSize: 10, color: '#0f6b4f', fontWeight: 600 } }, '✓ Settled')
                    : h('div', { className: 'round', style: { fontSize: 10, color: '#8b978f', marginTop: 1 } }, 'Bal: ' + this.fmtPKR(runBal)),
                ),
                h('div', { style: { display: 'flex', flexDirection: 'column', gap: 3, flexShrink: 0 } },
                  !u.returned ? h('button', { onClick: (e) => { e.stopPropagation(); this.markUdpiReturned(u.id); }, title: 'Settle amount', style: { padding: '4px 7px', borderRadius: 6, background: '#e8f5e9', color: '#0f6b4f', fontSize: 10, fontWeight: 700, border: 'none' } }, '₹') : null,
                  h('button', { onClick: (e) => { e.stopPropagation(); this.openUdharSlip(u.id); }, title: 'Slip (PDF)', 'aria-label': 'Udhar slip', style: { padding: '4px 7px', borderRadius: 6, background: '#e6eae5', color: '#16211c', fontSize: 10, fontWeight: 700, border: 'none' } }, '🧾'),
                  h('button', { onClick: (e) => { e.stopPropagation(); this.openUdpiModal(u.id); }, title: 'Edit', style: { padding: '4px 7px', borderRadius: 6, background: '#e6eae5', color: '#16211c', fontSize: 10, fontWeight: 700, border: 'none' } }, '✎'),
                  h('button', { onClick: (e) => { e.stopPropagation(); this.deleteUdpiEntry(u.id); }, title: 'Delete', style: { padding: '4px 7px', borderRadius: 6, background: '#fef2f2', color: '#c0392b', fontSize: 10, fontWeight: 700, border: 'none' } }, '🗑'),
                ),
              ),
              partials.length > 0 ? h('div', { style: { marginLeft: 46, paddingLeft: 10 } },
                ...partials.map((pr, pi) => h('div', { key: 'pr' + pi, style: { display: 'flex', alignItems: 'center', gap: 8, padding: '5px 10px', background: '#f0fdf4', borderRadius: 8, borderLeft: '3px solid #0f6b4f', fontSize: 11, marginBottom: 2 } },
                  h('span', { style: { color: '#0f6b4f', fontWeight: 600 } }, '↩ ' + this.fmtPKR(pr.amount)),
                  h('span', { style: { color: '#8b978f' } }, ' · ' + new Date(pr.date + 'T00:00:00').toLocaleDateString('en', { day: '2-digit', month: 'short' })),
                ))
              ) : null,
              u.photo ? h('div', { style: { marginLeft: 46, marginBottom: 4 } },
                h('img', { src: u.photo, onClick: () => window.open(u.photo, '_blank'), style: { width: 80, height: 60, borderRadius: 8, objectFit: 'cover', border: '1px solid #e6eae5', cursor: 'pointer' } }),
              ) : null,
            );
          }),
        );
      })(),
      (() => {
        const personInvoices = (this.state.invoices || []).filter(inv => inv.person.toLowerCase() === personName.toLowerCase());
        if (personInvoices.length === 0) return null;
        return h('div', { style: { marginTop: 16 } },
          this.sectionHeader('Invoices / Bills', 'بلز'),
          ...personInvoices.map(inv => h('div', { key: inv.id, onClick: () => this.setState({ invoiceView: inv.id }), style: { cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 10, padding: '12px 14px', background: '#fff', borderRadius: 12, border: '1px solid #e6eae5', marginBottom: 4 } },
            h('div', { style: { width: 32, height: 32, borderRadius: 8, background: '#dbeafe', color: '#2563eb', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 14, flexShrink: 0 } }, '📄'),
            h('div', { style: { flex: 1 } },
              h('div', { style: { fontWeight: 700, fontSize: 13, color: '#16211c' } }, inv.number),
              h('div', { style: { fontSize: 11, color: '#8b978f', marginTop: 2 } }, new Date(inv.date + 'T00:00:00').toLocaleDateString('en', { day: '2-digit', month: 'short', year: 'numeric' }) + ' · ' + inv.items.length + ' items'),
            ),
            h('div', { className: 'mono', style: { fontWeight: 800, fontSize: 14, color: '#16211c' } }, this.fmtPKR(inv.total)),
            h('div', { style: { color: '#9aa69f', fontSize: 16 } }, '›'),
          )),
        );
      })(),
      ),
      this.renderUdpiModal(),
      this.renderInvoiceModal(),
      this.renderUdharStatementModal(),
    );
  }

  renderInvoiceModal() {
    const h = this.h;
    const m = this.state.invoiceModal;
    if (!m.open) return null;
    const inpStyle = { width: '100%', border: '1px solid #ece8dc', borderRadius: 10, padding: '10px 12px', fontSize: 14, background: '#fdfcf8', outline: 'none' };
    const products = this.activeProducts();
    const total = m.items.reduce((s, it) => s + (parseFloat(it.price) || 0) * (parseInt(it.qty) || 1), 0);
    return h('div', { onClick: () => this.closeInvoiceModal(), style: { position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 100, padding: 16 } },
      h('div', { onClick: e => e.stopPropagation(), style: { background: '#ffffff', borderRadius: 20, padding: 24, width: '100%', maxWidth: 520, maxHeight: '90vh', overflowY: 'auto', animation: 'slideIn .2s ease' } },
        h('div', { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 } },
          h('div', {},
            h('div', { style: { fontSize: 18, fontWeight: 800 } }, '📄 New Invoice'),
            h('div', { className: 'ur', style: { fontSize: 12, color: '#7a7663' } }, 'نیا بل'),
          ),
          h('button', { onClick: () => this.closeInvoiceModal(), style: { width: 34, height: 34, borderRadius: 9, background: '#f4f1e6', fontSize: 16 } }, '✕'),
        ),
        h('div', { style: { display: 'grid', gap: 12 } },
          h('div', {},
            h('div', { style: { fontSize: 12, fontWeight: 600, color: '#3a4a3f', marginBottom: 6 } }, 'Bill To / بل بنام'),
            h('input', { type: 'text', value: m.person, onChange: e => this.setState({ invoiceModal: { ...m, person: e.target.value } }), placeholder: 'Person name...', style: inpStyle }),
          ),
          h('div', {},
            h('div', { style: { fontSize: 12, fontWeight: 600, color: '#3a4a3f', marginBottom: 6 } }, 'Date / تاریخ'),
            h('input', { type: 'date', value: m.date, onChange: e => this.setState({ invoiceModal: { ...m, date: e.target.value } }), style: inpStyle }),
          ),
          h('div', { style: { fontSize: 12, fontWeight: 700, color: '#3a4a3f', marginBottom: 4 } }, 'Items / آئٹمز'),
          ...m.items.map((it, idx) => h('div', { key: idx, style: { display: 'flex', gap: 8, alignItems: 'flex-start', background: '#f9f6ee', padding: 10, borderRadius: 10 } },
            h('div', { style: { flex: 3, display: 'grid', gap: 6 } },
              products.length > 0 ? h('select', { value: it.productId || '', onChange: e => this.selectInvoiceProduct(idx, e.target.value), style: { ...inpStyle, fontSize: 12, padding: '6px 8px' } },
                h('option', { value: '' }, 'Pick product or type below…'),
                products.map(p => h('option', { key: p.id, value: p.id }, p.emoji + ' ' + p.name + ' — ' + this.fmtPKR(p.price))),
              ) : null,
              h('input', { type: 'text', value: it.desc, onChange: e => this.setInvoiceItem(idx, 'desc', e.target.value), placeholder: 'Item name', style: { ...inpStyle, fontSize: 12, padding: '6px 8px' } }),
            ),
            h('input', { type: 'number', value: it.qty, onChange: e => this.setInvoiceItem(idx, 'qty', e.target.value), placeholder: 'Qty', style: { ...inpStyle, width: 50, fontSize: 12, padding: '6px 8px', textAlign: 'center' } }),
            h('input', { type: 'number', value: it.price, onChange: e => this.setInvoiceItem(idx, 'price', e.target.value), placeholder: 'Price', style: { ...inpStyle, width: 90, fontSize: 12, padding: '6px 8px' } }),
            m.items.length > 1 ? h('button', { onClick: () => this.removeInvoiceItem(idx), style: { padding: '4px 8px', borderRadius: 6, background: '#fdecea', color: '#a4362b', fontSize: 12, fontWeight: 700, flexShrink: 0 } }, '✕') : null,
          )),
          h('button', { onClick: () => this.addInvoiceItem(), style: { padding: '8px', borderRadius: 8, background: '#f4f1e6', color: '#3a4a3f', fontSize: 12, fontWeight: 600 } }, '+ Add Item'),
          h('div', {},
            h('div', { style: { fontSize: 12, fontWeight: 600, color: '#3a4a3f', marginBottom: 6 } }, 'Note (optional)'),
            h('input', { type: 'text', value: m.note, onChange: e => this.setState({ invoiceModal: { ...m, note: e.target.value } }), placeholder: 'Any note...', style: inpStyle }),
          ),
          h('div', { style: { textAlign: 'right', paddingTop: 8, borderTop: '2px solid #ece8dc' } },
            h('span', { style: { fontSize: 12, color: '#7a7663' } }, 'Total: '),
            h('span', { className: 'mono', style: { fontSize: 22, fontWeight: 800, color: '#0f6b4b' } }, this.fmtPKR(total)),
          ),
        ),
        h('div', { style: { display: 'flex', gap: 10, marginTop: 16 } },
          h('button', { onClick: () => this.closeInvoiceModal(), style: { flex: 1, padding: 12, borderRadius: 10, background: '#f4f1e6', fontWeight: 600 } }, 'Cancel'),
          h('button', { onClick: () => this.saveInvoice(), style: { flex: 2, padding: 12, borderRadius: 10, background: '#3b82f6', color: 'white', fontWeight: 700 } }, '📄 Create Invoice'),
        ),
      ),
    );
  }

  renderInvoiceView(invId) {
    const h = this.h;
    const inv = (this.state.invoices || []).find(x => x.id === invId);
    if (!inv) return h('div', { style: { textAlign: 'center', padding: 40, color: '#7a7663' } }, 'Invoice not found');
    return h('div', { className: 'screen', style: { maxWidth: 720 } },
      h('div', { style: { display: 'flex', alignItems: 'center', gap: 10, marginBottom: 16 } },
        h('button', { onClick: () => this.setState({ invoiceView: null }), style: { padding: '8px 14px', borderRadius: 10, background: '#f4f1e6', fontWeight: 700, fontSize: 16, color: '#3a4a3f' } }, '‹'),
        h('div', { style: { flex: 1 } },
          h('div', { style: { fontWeight: 800, fontSize: 16 } }, inv.number),
          h('div', { style: { fontSize: 12, color: '#7a7663' } }, new Date(inv.date + 'T00:00:00').toLocaleDateString('en', { day: '2-digit', month: 'short', year: 'numeric' })),
        ),
        h('button', { onClick: () => this.shareInvoiceWhatsApp(inv), style: { padding: '8px 14px', borderRadius: 10, background: '#25D366', color: 'white', fontWeight: 700, fontSize: 12, textDecoration: 'none' } }, '💬 Share'),
      ),
      this.card([
        h('div', { style: { textAlign: 'center', paddingBottom: 12, borderBottom: '2px dashed #ece8dc', marginBottom: 12 } },
          h('div', { style: { fontSize: 16, fontWeight: 800 } }, inv.shopName || 'Shop'),
          h('div', { style: { fontSize: 12, color: '#7a7663', marginTop: 2 } }, inv.number),
        ),
        h('div', { style: { display: 'flex', justifyContent: 'space-between', marginBottom: 12 } },
          h('div', {},
            h('div', { style: { fontSize: 10, fontWeight: 700, color: '#7a7663', textTransform: 'uppercase' } }, 'Bill To'),
            h('div', { style: { fontSize: 14, fontWeight: 700 } }, inv.person),
          ),
          h('div', { style: { textAlign: 'right' } },
            h('div', { style: { fontSize: 10, fontWeight: 700, color: '#7a7663', textTransform: 'uppercase' } }, 'Date'),
            h('div', { style: { fontSize: 14 } }, new Date(inv.date + 'T00:00:00').toLocaleDateString('en', { day: '2-digit', month: 'short', year: 'numeric' })),
          ),
        ),
        h('table', { style: { width: '100%', borderCollapse: 'collapse', fontSize: 13 } },
          h('thead', {},
            h('tr', { style: { borderBottom: '2px solid #ece8dc' } },
              h('th', { style: { textAlign: 'left', padding: '8px 4px', fontWeight: 700, color: '#7a7663', fontSize: 10, textTransform: 'uppercase' } }, '#'),
              h('th', { style: { textAlign: 'left', padding: '8px 4px', fontWeight: 700, color: '#7a7663', fontSize: 10, textTransform: 'uppercase' } }, 'Item'),
              h('th', { style: { textAlign: 'center', padding: '8px 4px', fontWeight: 700, color: '#7a7663', fontSize: 10, textTransform: 'uppercase' } }, 'Qty'),
              h('th', { style: { textAlign: 'right', padding: '8px 4px', fontWeight: 700, color: '#7a7663', fontSize: 10, textTransform: 'uppercase' } }, 'Price'),
              h('th', { style: { textAlign: 'right', padding: '8px 4px', fontWeight: 700, color: '#7a7663', fontSize: 10, textTransform: 'uppercase' } }, 'Total'),
            ),
          ),
          h('tbody', {},
            inv.items.map((it, i) => h('tr', { key: i, style: { borderBottom: '1px solid #f2eee2' } },
              h('td', { style: { padding: '8px 4px', color: '#7a7663' } }, i + 1),
              h('td', { style: { padding: '8px 4px', fontWeight: 600 } }, it.desc),
              h('td', { style: { padding: '8px 4px', textAlign: 'center' } }, it.qty),
              h('td', { className: 'mono', style: { padding: '8px 4px', textAlign: 'right' } }, this.fmtPKR(it.price)),
              h('td', { className: 'mono', style: { padding: '8px 4px', textAlign: 'right', fontWeight: 700 } }, this.fmtPKR(it.price * it.qty)),
            )),
          ),
        ),
        h('div', { style: { display: 'flex', justifyContent: 'flex-end', paddingTop: 12, borderTop: '2px solid #ece8dc', marginTop: 8 } },
          h('div', { style: { textAlign: 'right' } },
            h('span', { style: { fontSize: 13, color: '#7a7663', marginRight: 10 } }, 'Grand Total:'),
            h('span', { className: 'mono', style: { fontSize: 22, fontWeight: 800, color: '#0f6b4b' } }, this.fmtPKR(inv.total)),
          ),
        ),
        inv.note ? h('div', { style: { marginTop: 12, padding: '8px 12px', background: '#f9f6ee', borderRadius: 8, fontSize: 12, color: '#7a7663' } }, '📝 ' + inv.note) : null,
      ]),
    );
  }

  renderStaff() {
    const h = this.h;
    const owner = this._isOwner();
    if (owner && this.state.staffLogins === null && !this._loginsReq) { this._loginsReq = true; this.loadStaffLogins(); }
    if (this.state.staffView) return this.renderStaffDetail(this.state.staffView);
    const allStaff = this.activeStaff();
    const logins = owner ? this.state.staffLogins : null;
    const orphans = (logins || []).filter(l => !allStaff.some(s => s.id === l.staff_id));
    const totalSalary = allStaff.reduce((s, st) => s + (st.salary || 0), 0);
    const today = this.state.attendanceDate || this.todayStr();
    const present = allStaff.filter(s => (s.attendance || {})[today] === 'present').length;
    const absent = allStaff.filter(s => (s.attendance || {})[today] === 'absent').length;

    return h('div', { className: 'screen', style: { maxWidth: 720 } },
      h('div', { style: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(130px,1fr))', gap: 10, marginBottom: 14 } },
        this.card([
          h('div', { style: { fontSize: 10, fontWeight: 700, color: '#7a7663', textTransform: 'uppercase', letterSpacing: '0.05em' } }, 'Total Staff'),
          h('div', { className: 'mono', style: { fontSize: 20, fontWeight: 800, color: '#1a2b1f', marginTop: 2 } }, allStaff.length),
        ]),
        this.card([
          h('div', { style: { fontSize: 10, fontWeight: 700, color: '#7a7663', textTransform: 'uppercase', letterSpacing: '0.05em' } }, 'Monthly Payroll'),
          h('div', { className: 'ur', style: { fontSize: 11, color: '#7a7663' } }, 'ماہانہ تنخواہ'),
          h('div', { className: 'mono', style: { fontSize: 16, fontWeight: 800, color: '#b91c1c', marginTop: 2 } }, this.fmtPKR(totalSalary)),
        ]),
        this.card([
          h('div', { style: { fontSize: 10, fontWeight: 700, color: '#0f6b4b', textTransform: 'uppercase', letterSpacing: '0.05em' } }, 'Present Today'),
          h('div', { className: 'mono', style: { fontSize: 20, fontWeight: 800, color: '#0f6b4b', marginTop: 2 } }, present + '/' + allStaff.length),
        ]),
      ),
      h('div', { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12, flexWrap: 'wrap', gap: 10 } },
        h('div', { style: { display: 'flex', alignItems: 'center', gap: 8 } },
          h('div', { style: { fontSize: 12, fontWeight: 600, color: '#7a7663' } }, 'Attendance Date:'),
          h('input', { type: 'date', value: today, onChange: e => this.setState({ attendanceDate: e.target.value }), style: { border: '1px solid #ece8dc', borderRadius: 8, padding: '6px 10px', fontSize: 13, background: '#fdfcf8' } }),
        ),
        h('button', { onClick: () => this.openStaffModal(), style: { padding: '10px 16px', borderRadius: 10, background: '#0f6b4b', color: 'white', fontWeight: 700, fontSize: 13 } }, '+ Add Staff'),
      ),
      allStaff.length === 0
        ? this.card([h('div', { style: { textAlign: 'center', padding: 20, color: '#7a7663' } },
            h('div', { style: { fontSize: 32, marginBottom: 8 } }, '👷'),
            h('div', { style: { fontWeight: 600, fontSize: 14 } }, 'No staff members yet'),
            h('div', { className: 'ur', style: { fontSize: 13, marginTop: 4 } }, 'ابھی تک کوئی ملازم نہیں'),
          )])
        : h('div', {},
          allStaff.map(s => {
            const att = (s.attendance || {})[today];
            const attColor = att === 'present' ? '#0f6b4b' : att === 'absent' ? '#b91c1c' : att === 'half' ? '#a26a10' : '#7a7663';
            const attBg = att === 'present' ? '#eaf5ee' : att === 'absent' ? '#fdecea' : att === 'half' ? '#fdf2d9' : '#f4f1e6';
            const attLabel = att === 'present' ? 'P' : att === 'absent' ? 'A' : att === 'half' ? '½' : '—';
            const totalPaid = (s.salaryPayments || []).reduce((sum, p) => sum + p.net, 0);
            return this.card([
              h('div', { style: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 } },
                h('div', { onClick: () => this.setState({ staffView: s.id }), style: { cursor: 'pointer', flex: 1 } },
                  h('div', { style: { fontWeight: 700, fontSize: 14, color: '#1a2b1f' } }, s.name),
                  h('div', { style: { fontSize: 11, color: '#7a7663', marginTop: 2 } },
                    (s.role || 'Staff') + ' · ' + this.fmtPKR(s.salary || 0) + '/mo',
                  ),
                  logins ? (() => {
                    const lg = this._loginOf(s.id);
                    const on = lg && lg.active;
                    return h('div', { style: { display: 'inline-block', marginTop: 5, fontSize: 11, fontWeight: 700, padding: '2px 8px', borderRadius: 999, background: on ? '#eaf5ee' : '#f4f1e6', color: on ? '#0f6b4b' : '#7a7663' } },
                      lg ? '🔑 @' + lg.username + ' · ' + (ROLE_LABEL[lg.role] || lg.role) + (lg.active ? '' : ' · disabled') : 'No login');
                  })() : null,
                ),
                h('div', { style: { display: 'flex', gap: 4, alignItems: 'center' } },
                  ['present', 'half', 'absent'].map(status => {
                    const label = status === 'present' ? 'P' : status === 'absent' ? 'A' : '½';
                    const c = status === 'present' ? '#0f6b4b' : status === 'absent' ? '#b91c1c' : '#a26a10';
                    const bg = status === 'present' ? '#eaf5ee' : status === 'absent' ? '#fdecea' : '#fdf2d9';
                    return h('button', { key: status, onClick: () => this.markAttendance(s.id, today, att === status ? null : status), style: { width: 32, height: 32, borderRadius: 8, fontWeight: 800, fontSize: 12, color: att === status ? 'white' : c, background: att === status ? c : bg, border: 'none' } }, label);
                  }),
                ),
              ),
            ]);
          }),
        ),
      orphans.length ? h('div', { style: { marginTop: 18 } },
        this.sectionHeader('Logins without a staff profile', 'بغیر پروفائل لاگ ان'),
        orphans.map(lg => this.card([
          h('div', { key: lg.user_id, style: { display: 'flex', alignItems: 'center', gap: 10 } },
            h('div', { style: { flex: 1, opacity: lg.active ? 1 : 0.6 } },
              h('div', { style: { fontWeight: 700, fontSize: 14 } }, lg.name || lg.username),
              h('div', { style: { fontSize: 11, color: '#7a7663', marginTop: 2 } }, '🔑 @' + lg.username + ' · ' + (ROLE_LABEL[lg.role] || lg.role) + (lg.active ? '' : ' · disabled')),
            ),
            h('button', { onClick: () => this.adoptLogin(lg), style: { padding: '8px 12px', borderRadius: 10, background: '#eaf5ee', color: '#0f6b4b', fontWeight: 700, fontSize: 12 } }, '+ Add to staff'),
          ),
        ])),
      ) : null,
      this.renderStaffModal(),
    );
  }

  renderStaffAudit() {
    const h = this.h;
    const tabs = [this.canUse('staff') && ['staff', '👷 Staff'], this.canUse('audit') && ['log', '🛡️ Activity log']].filter(Boolean);
    const tab = tabs.some(t => t[0] === this.state.auditTab) ? this.state.auditTab : tabs[0][0];
    return h('div', {},
      tabs.length > 1 ? h('div', { style: { display: 'flex', gap: 8, marginBottom: 14 } },
        tabs.map(([k, l]) => h('button', { key: k, onClick: () => this.setState({ auditTab: k, staffView: null }), style: { padding: '8px 16px', borderRadius: 999, fontWeight: 700, fontSize: 13, background: tab === k ? '#0f6b4b' : '#fff', color: tab === k ? '#fff' : '#1a2b1f', border: '1px solid ' + (tab === k ? '#0f6b4b' : '#ece8dc') } }, l)),
      ) : null,
      tab === 'staff' ? this.renderStaff() : h(AuditPanel, { api: this.apiJson }),
    );
  }

  renderStaffModal() {
    const h = this.h;
    const m = this.state.staffModal;
    if (!m.open) return null;
    const inpStyle = { width: '100%', border: '1px solid #ece8dc', borderRadius: 10, padding: '10px 12px', fontSize: 14, background: '#fdfcf8', outline: 'none' };
    return h('div', { onClick: () => this.closeStaffModal(), style: { position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 100, padding: 16 } },
      h('div', { onClick: e => e.stopPropagation(), style: { background: '#ffffff', borderRadius: 20, padding: 24, width: '100%', maxWidth: m.giveLogin || m.edit ? 640 : 440, maxHeight: '92vh', overflowY: 'auto', animation: 'slideIn .2s ease' } },
        h('div', { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 } },
          h('div', { style: { fontSize: 18, fontWeight: 800 } }, m.editId ? '✎ Edit Staff' : '+ Add Staff'),
          h('button', { onClick: () => this.closeStaffModal(), style: { width: 34, height: 34, borderRadius: 9, background: '#f4f1e6', fontSize: 16 } }, '✕'),
        ),
        h('div', { style: { display: 'grid', gap: 12 } },
          h('div', {},
            h('div', { style: { fontSize: 12, fontWeight: 600, color: '#3a4a3f', marginBottom: 6 } }, 'Name / نام *'),
            h('input', { type: 'text', value: m.name, onChange: e => this.setState({ staffModal: { ...m, name: e.target.value } }), placeholder: 'Staff name', style: inpStyle }),
          ),
          h('div', { style: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 } },
            h('div', {},
              h('div', { style: { fontSize: 12, fontWeight: 600, color: '#3a4a3f', marginBottom: 6 } }, 'Phone / فون'),
              h('input', { type: 'tel', value: m.phone, onChange: e => this.setState({ staffModal: { ...m, phone: e.target.value } }), placeholder: '03xx', style: inpStyle }),
            ),
            h('div', {},
              h('div', { style: { fontSize: 12, fontWeight: 600, color: '#3a4a3f', marginBottom: 6 } }, 'Role / کردار'),
              h('input', { type: 'text', value: m.role, onChange: e => this.setState({ staffModal: { ...m, role: e.target.value } }), placeholder: 'e.g. Salesman', style: inpStyle }),
            ),
          ),
          h('div', { style: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 } },
            h('div', {},
              h('div', { style: { fontSize: 12, fontWeight: 600, color: '#3a4a3f', marginBottom: 6 } }, 'Salary / تنخواہ (Rs)'),
              h('input', { type: 'number', value: m.salary, onChange: e => this.setState({ staffModal: { ...m, salary: e.target.value } }), placeholder: '0', style: inpStyle }),
            ),
            h('div', {},
              h('div', { style: { fontSize: 12, fontWeight: 600, color: '#3a4a3f', marginBottom: 6 } }, 'Join Date'),
              h('input', { type: 'date', value: m.joinDate, onChange: e => this.setState({ staffModal: { ...m, joinDate: e.target.value } }), style: inpStyle }),
            ),
          ),
          this._isOwner() && m.edit ? h('div', { style: { borderTop: '1px solid #ece8dc', paddingTop: 12 } },
            h('div', { style: { fontSize: 14, fontWeight: 700, marginBottom: 10 } }, '🔑 Login & access'),
            h(EditLoginFields, { value: m.edit, hasPin: m.edit.hasPin, onChange: v => this.setState(st => ({ staffModal: { ...st.staffModal, edit: v } })) }),
            h('div', { style: { fontSize: 12, color: '#7a7663' } }, 'A new username or password works from their next sign-in; access from their next reload.'),
          ) : null,
          this._isOwner() && !m.edit ? h('div', { style: { borderTop: '1px solid #ece8dc', paddingTop: 12 } },
            h('label', { style: { display: 'flex', alignItems: 'center', gap: 8, fontSize: 14, fontWeight: 700, cursor: 'pointer' } },
              h('input', { type: 'checkbox', checked: !!m.giveLogin, onChange: e => this.setState({ staffModal: { ...m, giveLogin: e.target.checked } }), style: { width: 18, height: 18 } }),
              '🔑 Give them a login to the app',
            ),
            m.giveLogin ? h('div', { style: { marginTop: 12 } },
              h(NewLoginFields, { value: m.login, onChange: v => this.setState(st => ({ staffModal: { ...st.staffModal, login: v } })) }),
            ) : h('div', { style: { fontSize: 12, color: '#7a7663', marginTop: 4 } }, 'You can also add it later from their page.'),
          ) : null,
        ),
        h('div', { style: { display: 'flex', gap: 10, marginTop: 20 } },
          m.editId ? h('button', { onClick: () => this.deleteStaff(m.editId), style: { padding: '12px 16px', borderRadius: 10, background: '#fdecea', color: '#a4362b', fontWeight: 600, fontSize: 13 } }, '🗑') : null,
          h('button', { onClick: () => this.closeStaffModal(), style: { flex: 1, padding: 12, borderRadius: 10, background: '#f4f1e6', fontWeight: 600 } }, 'Cancel'),
          h('button', { disabled: !!m.busy, onClick: () => this.saveStaff(), style: { flex: 2, padding: 12, borderRadius: 10, background: '#0f6b4b', color: 'white', fontWeight: 700, opacity: m.busy ? 0.6 : 1 } }, m.busy ? 'Saving…' : m.editId ? '✓ Save' : '+ Add Staff'),
        ),
      ),
    );
  }

  renderStaffDetail(staffId) {
    const h = this.h;
    const s = this.activeStaff().find(x => x.id === staffId);
    if (!s) return h('div', { style: { textAlign: 'center', padding: 40, color: '#7a7663' } }, 'Staff not found');
    const payments = (s.salaryPayments || []).slice().sort((a, b) => (b.date || '').localeCompare(a.date || ''));
    const totalPaid = payments.reduce((sum, p) => sum + p.net, 0);
    const totalAdvance = payments.reduce((sum, p) => sum + (p.advance || 0), 0);
    const accs = this.getAccounts();

    const now = new Date();
    const curMonth = now.getFullYear() + '-' + String(now.getMonth() + 1).padStart(2, '0');
    const monthNames = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
    const attDays = Object.entries(s.attendance || {}).filter(([d]) => d.startsWith(curMonth));
    const presentDays = attDays.filter(([,v]) => v === 'present').length;
    const halfDays = attDays.filter(([,v]) => v === 'half').length;
    const absentDays = attDays.filter(([,v]) => v === 'absent').length;
    const workingDays = presentDays + halfDays * 0.5;

    const sm = this.state.salaryModal;

    return h('div', { className: 'screen', style: { maxWidth: 720 } },
      h('div', { style: { display: 'flex', alignItems: 'center', gap: 10, marginBottom: 16 } },
        h('button', { onClick: () => this.setState({ staffView: null }), style: { padding: '8px 14px', borderRadius: 10, background: '#f4f1e6', fontWeight: 700, fontSize: 16, color: '#3a4a3f' } }, '‹'),
        h('div', { style: { flex: 1 } },
          h('div', { style: { fontWeight: 800, fontSize: 18 } }, s.name),
          h('div', { style: { fontSize: 12, color: '#7a7663' } }, (s.role || 'Staff') + ' · ' + this.fmtPKR(s.salary || 0) + '/mo'),
        ),
        h('button', { onClick: () => this.openStaffModal(s.id), style: { padding: '8px 14px', borderRadius: 10, background: '#f4f1e6', fontWeight: 700, fontSize: 12, color: '#3a4a3f' } }, '✎ Edit'),
      ),
      h('div', { style: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(130px,1fr))', gap: 10, marginBottom: 14 } },
        this.card([
          h('div', { style: { fontSize: 10, fontWeight: 700, color: '#7a7663', textTransform: 'uppercase', letterSpacing: '0.05em' } }, monthNames[now.getMonth()] + ' Attendance'),
          h('div', { style: { display: 'flex', gap: 8, marginTop: 4, fontSize: 13, fontWeight: 700 } },
            h('span', { style: { color: '#0f6b4b' } }, presentDays + 'P'),
            h('span', { style: { color: '#a26a10' } }, halfDays + '½'),
            h('span', { style: { color: '#b91c1c' } }, absentDays + 'A'),
          ),
        ]),
        this.card([
          h('div', { style: { fontSize: 10, fontWeight: 700, color: '#7a7663', textTransform: 'uppercase', letterSpacing: '0.05em' } }, 'Working Days'),
          h('div', { className: 'mono', style: { fontSize: 20, fontWeight: 800, color: '#1a2b1f', marginTop: 2 } }, workingDays),
        ]),
        this.card([
          h('div', { style: { fontSize: 10, fontWeight: 700, color: '#7a7663', textTransform: 'uppercase', letterSpacing: '0.05em' } }, 'Total Paid'),
          h('div', { className: 'mono', style: { fontSize: 16, fontWeight: 800, color: '#b91c1c', marginTop: 2 } }, this.fmtPKR(totalPaid)),
        ]),
      ),
      this._isOwner() && this.state.staffLogins ? h(LoginCard, { key: s.id, api: this.apiJson, login: this._loginOf(s.id) || null, staffId: s.id, name: s.name, phone: this._waPhone(s.phone), onChanged: this.loadStaffLogins }) : null,
      h('button', { onClick: () => this.openSalaryModal(s.id), style: { width: '100%', padding: '12px', borderRadius: 10, background: '#3b82f6', color: 'white', fontWeight: 700, fontSize: 13, marginBottom: 16 } }, '💰 Pay Salary / تنخواہ دیں'),
      this.sectionHeader('Salary History', 'تنخواہ کی تاریخ'),
      payments.length === 0
        ? h('div', { style: { textAlign: 'center', padding: 20, color: '#7a7663', fontSize: 13 } }, 'No salary payments yet')
        : h('div', {},
          payments.map((p, idx) => {
            const acc = accs.find(a => a.id === p.accountId);
            return h('div', { key: p.id, style: { display: 'flex', alignItems: 'center', gap: 10, padding: '10px 12px', background: idx % 2 === 0 ? '#fdfcf8' : '#f9f6ee', borderRadius: 10, marginBottom: 4, borderLeft: '3px solid #3b82f6' } },
              h('div', { style: { flex: 1 } },
                h('div', { style: { fontSize: 13, fontWeight: 600 } }, p.month + ' salary'),
                h('div', { style: { fontSize: 11, color: '#7a7663', marginTop: 2 } },
                  new Date(p.date + 'T00:00:00').toLocaleDateString('en', { day: '2-digit', month: 'short', year: 'numeric' }),
                  acc ? ' · ' + acc.emoji + ' ' + acc.name : '',
                ),
                p.note ? h('div', { style: { fontSize: 10, color: '#7a7663', marginTop: 1 } }, p.note) : null,
              ),
              h('div', { style: { textAlign: 'right' } },
                h('div', { className: 'mono', style: { fontWeight: 800, fontSize: 14, color: '#b91c1c' } }, this.fmtPKR(p.net)),
                p.advance > 0 ? h('div', { style: { fontSize: 10, color: '#a26a10' } }, 'Adv: -' + this.fmtPKR(p.advance)) : null,
              ),
            );
          }),
        ),
      s.phone ? h('div', { style: { marginTop: 16 } },
        h('div', { style: { fontSize: 11, color: '#7a7663' } }, '📞 ' + s.phone),
      ) : null,
      s.joinDate ? h('div', { style: { fontSize: 11, color: '#7a7663', marginTop: 4 } }, 'Joined: ' + new Date(s.joinDate + 'T00:00:00').toLocaleDateString('en', { day: '2-digit', month: 'short', year: 'numeric' })) : null,
      this.renderStaffModal(),
      sm.open ? this.renderSalaryModal() : null,
    );
  }

  renderSalaryModal() {
    const h = this.h;
    const m = this.state.salaryModal;
    const s = this.activeStaff().find(x => x.id === m.staffId);
    if (!s) return null;
    const accs = this.getAccounts();
    const inpStyle = { width: '100%', border: '1px solid #ece8dc', borderRadius: 10, padding: '10px 12px', fontSize: 14, background: '#fdfcf8', outline: 'none' };
    const gross = parseFloat(m.amount) || 0;
    const advance = parseFloat(m.advance) || 0;
    const net = Math.max(0, gross - advance);
    return h('div', { onClick: () => this.closeSalaryModal(), style: { position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 100, padding: 16 } },
      h('div', { onClick: e => e.stopPropagation(), style: { background: '#ffffff', borderRadius: 20, padding: 24, width: '100%', maxWidth: 440, animation: 'slideIn .2s ease' } },
        h('div', { style: { fontSize: 18, fontWeight: 800, marginBottom: 16 } }, '💰 Pay Salary — ' + s.name),
        h('div', { style: { display: 'grid', gap: 12 } },
          h('div', { style: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 } },
            h('div', {},
              h('div', { style: { fontSize: 12, fontWeight: 600, color: '#3a4a3f', marginBottom: 6 } }, 'Month'),
              h('input', { type: 'month', value: m.month, onChange: e => this.setState({ salaryModal: { ...m, month: e.target.value } }), style: inpStyle }),
            ),
            h('div', {},
              h('div', { style: { fontSize: 12, fontWeight: 600, color: '#3a4a3f', marginBottom: 6 } }, 'Account / اکاؤنٹ'),
              h('select', { value: m.accountId, onChange: e => this.setState({ salaryModal: { ...m, accountId: e.target.value } }), style: inpStyle },
                accs.map(a => h('option', { key: a.id, value: a.id }, a.emoji + ' ' + a.name)),
              ),
            ),
          ),
          h('div', { style: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 } },
            h('div', {},
              h('div', { style: { fontSize: 12, fontWeight: 600, color: '#3a4a3f', marginBottom: 6 } }, 'Gross Salary / کل تنخواہ'),
              h('input', { type: 'number', value: m.amount, onChange: e => this.setState({ salaryModal: { ...m, amount: e.target.value } }), placeholder: '0', className: 'mono', style: inpStyle }),
            ),
            h('div', {},
              h('div', { style: { fontSize: 12, fontWeight: 600, color: '#3a4a3f', marginBottom: 6 } }, 'Advance Deduct / ایڈوانس'),
              h('input', { type: 'number', value: m.advance, onChange: e => this.setState({ salaryModal: { ...m, advance: e.target.value } }), placeholder: '0', className: 'mono', style: inpStyle }),
            ),
          ),
          h('div', {},
            h('div', { style: { fontSize: 12, fontWeight: 600, color: '#3a4a3f', marginBottom: 6 } }, 'Note (optional)'),
            h('input', { type: 'text', value: m.note, onChange: e => this.setState({ salaryModal: { ...m, note: e.target.value } }), placeholder: 'Any note...', style: inpStyle }),
          ),
          h('div', { style: { textAlign: 'right', paddingTop: 8, borderTop: '2px solid #ece8dc' } },
            advance > 0 ? h('div', { style: { fontSize: 12, color: '#a26a10', marginBottom: 4 } }, 'Gross: ' + this.fmtPKR(gross) + ' − Advance: ' + this.fmtPKR(advance)) : null,
            h('span', { style: { fontSize: 12, color: '#7a7663' } }, 'Net Pay: '),
            h('span', { className: 'mono', style: { fontSize: 22, fontWeight: 800, color: '#0f6b4b' } }, this.fmtPKR(net)),
          ),
        ),
        h('div', { style: { display: 'flex', gap: 10, marginTop: 16 } },
          h('button', { onClick: () => this.closeSalaryModal(), style: { flex: 1, padding: 12, borderRadius: 10, background: '#f4f1e6', fontWeight: 600 } }, 'Cancel'),
          h('button', { onClick: () => this.paySalary(), style: { flex: 2, padding: 12, borderRadius: 10, background: '#3b82f6', color: 'white', fontWeight: 700 } }, '💰 Pay ' + this.fmtPKR(net)),
        ),
      ),
    );
  }

  renderDayBook() {
    const h = this.h;
    const accs = this.getAccounts();
    const selIds = this.getReportAccounts();
    const allSelected = !this.state.reportAccounts;
    const dateStr = this.state.dayBookDate || this.todayStr();
    const allTx = this._buildTxList();
    const dayTx = allTx.filter(tx => tx.date === dateStr && (allSelected || selIds.includes(tx.accountId)));
    const dayTxNoUdhar = dayTx.filter(tx => tx.source !== 'udpi' && !(tx.source === 'ledger' && (tx.ledgerEntry.udpiRef || tx.ledgerEntry.category === 'Udhar' || tx.ledgerEntry.category === 'Udhar Return')));
    const dbs = this.state.dayBookSection || 'all';
    const filteredDayTx = dbs === 'all' ? dayTxNoUdhar : dbs === 'expenses' ? dayTxNoUdhar.filter(tx => tx.source === 'ledger' && tx.ledgerEntry.category !== 'Product Cost' && tx.ledgerEntry.category !== 'Down Payment') : dayTxNoUdhar.filter(tx => tx.source === 'plan' || (tx.source === 'ledger' && (tx.ledgerEntry.category === 'Product Cost' || tx.ledgerEntry.category === 'Down Payment')));

    let totalIn = 0, totalOut = 0;
    filteredDayTx.forEach(tx => {
      if (tx.source === 'plan') { totalIn += tx.amount; }
      else if (tx.source === 'ledger') {
        if (tx.ledgerEntry.type === 'income') totalIn += tx.amount;
        else totalOut += tx.amount;
      }
    });
    const net = totalIn - totalOut;

    const shiftDay = (offset) => {
      const d = new Date(dateStr + 'T00:00:00');
      d.setDate(d.getDate() + offset);
      this.setState({ dayBookDate: this._localDateStr(d) });
    };
    const isToday = dateStr === this.todayStr();
    const dayLabel = new Date(dateStr + 'T00:00:00').toLocaleDateString('en', { weekday: 'long', day: 'numeric', month: 'short', year: 'numeric' });

    return h('div', { className: 'screen', style: { maxWidth: 720 } },
      h('div', { style: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12, gap: 8 } },
        h('button', { onClick: () => shiftDay(-1), style: { padding: '8px 14px', borderRadius: 10, background: '#f4f1e6', fontWeight: 700, fontSize: 16, color: '#3a4a3f' } }, '‹'),
        h('div', { style: { textAlign: 'center', flex: 1 } },
          h('div', { style: { fontWeight: 700, fontSize: 15 } }, dayLabel),
          h('div', { className: 'ur', style: { fontSize: 12, color: '#7a7663' } }, isToday ? 'آج' : ''),
        ),
        h('button', { onClick: () => shiftDay(1), style: { padding: '8px 14px', borderRadius: 10, background: '#f4f1e6', fontWeight: 700, fontSize: 16, color: '#3a4a3f' } }, '›'),
        !isToday ? h('button', { onClick: () => this.setState({ dayBookDate: this.todayStr() }), style: { padding: '8px 12px', borderRadius: 10, background: '#eaf5ee', fontWeight: 600, fontSize: 12, color: '#0f6b4b' } }, 'Today') : null,
      ),
      h('div', { style: { display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 12, alignItems: 'center' } },
        h('span', { style: { fontSize: 11, color: '#7a7663', fontWeight: 600 } }, 'Accounts:'),
        ...accs.map(acc => {
          const active = selIds.includes(acc.id);
          return h('button', { key: acc.id, onClick: () => this.toggleReportAccount(acc.id), style: { padding: '4px 10px', borderRadius: 8, fontSize: 11, fontWeight: 600, background: active ? '#eaf5ee' : '#f4f1e6', color: active ? '#0f6b4b' : '#7a7663', border: '1px solid ' + (active ? '#0f6b4b' : '#ece8dc') } }, acc.emoji + ' ' + acc.name);
        }),
        allSelected ? null : h('button', { onClick: () => this.setState({ reportAccounts: null }), style: { padding: '4px 8px', borderRadius: 8, fontSize: 10, fontWeight: 600, background: '#fff', color: '#7a7663', border: '1px solid #ece8dc' } }, '✕ Reset'),
        h('button', { onClick: () => this.setState({ dailyReport: { date: dateStr } }), style: { marginLeft: 'auto', padding: '6px 12px', borderRadius: 8, fontSize: 12, fontWeight: 700, background: '#eaf5ee', color: '#0f6b4b', border: '1px solid #b9dcc8' } }, '📋 Daily report'),
        h('button', { onClick: () => this.downloadReportPDF('daily'), style: { padding: '6px 12px', borderRadius: 8, fontSize: 12, fontWeight: 600, background: '#0f6b4b', color: '#fff', display: 'flex', alignItems: 'center', gap: 4 } }, '⬇ PDF'),
      ),
      h('div', { style: { display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 10, marginBottom: 16 } },
        h('div', { style: { background: '#ffffff', border: '1px solid #ece8dc', borderRadius: 12, padding: 14, textAlign: 'center' } },
          h('div', { style: { fontSize: 10, fontWeight: 600, color: '#7a7663', textTransform: 'uppercase' } }, 'Money In'),
          h('div', { className: 'ur', style: { fontSize: 10, color: '#7a7663' } }, 'آمد'),
          h('div', { className: 'mono', style: { fontSize: 18, fontWeight: 800, color: '#0f6b4b', marginTop: 4 } }, this.fmtPKR(totalIn)),
        ),
        h('div', { style: { background: '#ffffff', border: '1px solid #ece8dc', borderRadius: 12, padding: 14, textAlign: 'center' } },
          h('div', { style: { fontSize: 10, fontWeight: 600, color: '#7a7663', textTransform: 'uppercase' } }, 'Money Out'),
          h('div', { className: 'ur', style: { fontSize: 10, color: '#7a7663' } }, 'خرچ'),
          h('div', { className: 'mono', style: { fontSize: 18, fontWeight: 800, color: '#b91c1c', marginTop: 4 } }, this.fmtPKR(totalOut)),
        ),
        h('div', { style: { background: '#ffffff', border: '1px solid #ece8dc', borderRadius: 12, padding: 14, textAlign: 'center' } },
          h('div', { style: { fontSize: 10, fontWeight: 600, color: '#7a7663', textTransform: 'uppercase' } }, 'Net'),
          h('div', { className: 'ur', style: { fontSize: 10, color: '#7a7663' } }, 'خالص'),
          h('div', { className: 'mono', style: { fontSize: 18, fontWeight: 800, color: net >= 0 ? '#0f6b4b' : '#b91c1c', marginTop: 4 } }, (net >= 0 ? '+' : '-') + this.fmtPKR(Math.abs(net))),
        ),
      ),
      h('div', { style: { display: 'flex', gap: 4, marginBottom: 14 } },
        ...[['All', 'سب', 'all', '📊'], ['Expenses', 'اخراجات', 'expenses', '💰'], ['Plans', 'قسطیں', 'plans', '📋']].map(([label, ur, val, icon]) =>
          h('button', { key: val, onClick: () => this.setState({ dayBookSection: val }), style: { flex: 1, padding: '8px 4px', borderRadius: 10, fontSize: 11, fontWeight: 700, background: dbs === val ? '#0f6b4b' : '#fdfcf8', color: dbs === val ? 'white' : '#3a4a3f', border: '1px solid ' + (dbs === val ? '#0f6b4b' : '#ece8dc'), textAlign: 'center' } },
            h('div', {}, icon + ' ' + label),
            h('div', { className: 'ur', style: { fontSize: 9, marginTop: 1, opacity: 0.8 } }, ur),
          ),
        ),
      ),
      this.card([
        this.sectionHeader('Transactions', 'لین دین', h('span', { style: { fontSize: 12, color: '#7a7663' } }, filteredDayTx.length + ' entries')),
        filteredDayTx.length === 0
          ? h('div', { style: { padding: '24px 0', textAlign: 'center', color: '#7a7663', fontSize: 14 } },
              h('div', { style: { fontSize: 32, marginBottom: 8 } }, '📭'),
              h('div', { style: { fontWeight: 600 } }, 'No transactions this day'),
              h('div', { className: 'ur', style: { fontSize: 12, marginTop: 4 } }, 'آج کوئی لین دین نہیں'),
            )
          : this._renderTxList(filteredDayTx, accs, true),
      ]),
    );
  }

  renderPnL() {
    const h = this.h;
    const now = new Date();
    const selMonth = this.state.pnlMonth || (now.getFullYear() + '-' + String(now.getMonth() + 1).padStart(2, '0'));
    const accs = this.getAccounts();
    const selIds = this.getReportAccounts();
    const allSelected = !this.state.reportAccounts;

    const profitOf = (pl) => {
      const financed = Math.max(0, pl.total - (pl.down || 0));
      const scheduleTotal = (pl.schedule || []).reduce((s, x) => s + x.amount, 0);
      return Math.max(0, scheduleTotal - financed);
    };

    const months = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      months.push(d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0'));
    }

    const buildMonth = (mKey) => {
      let instCollected = 0, instProfit = 0, downPayments = 0, productCost = 0;
      this.activePlans().forEach(pl => {
        const profit = profitOf(pl);
        const scheduleTotal = pl.schedule.reduce((s, x) => s + x.amount, 0) || 1;
        const profitPerRupee = profit / scheduleTotal;
        const idPart = (pl.id || '').replace(/^pl_/, '');
        const createdMs = parseInt(idPart, 36);
        const createdDate = isFinite(createdMs) && createdMs > 0 ? new Date(createdMs) : (pl.startDate ? new Date(pl.startDate) : null);
        const createdKey = createdDate ? createdDate.getFullYear() + '-' + String(createdDate.getMonth() + 1).padStart(2, '0') : '';
        if (createdKey === mKey && (selIds.length >= accs.length || selIds.includes(pl.accountId))) {
          downPayments += (pl.down || 0);
          productCost += (pl.total || 0);
        }
        pl.schedule.forEach(s => {
          if (s.paid && s.paidDate && s.paidDate.slice(0, 7) === mKey && (selIds.length >= accs.length || selIds.includes(s.accountId || pl.accountId))) {
            instCollected += (s.amountPaid || s.amount);
            instProfit += (s.amountPaid || s.amount) * profitPerRupee;
          }
        });
      });

      // Exclude plan-related ledger entries — they're counted from plan records above.
      const mLedger = this.activeLedger().filter(le => le.date && le.date.slice(0, 7) === mKey && (selIds.length >= accs.length || selIds.includes(le.accountId)) && !le.udpiRef && le.category !== 'Udhar' && le.category !== 'Udhar Return' && !this._isPlanLedgerEntry(le));
      const ledgerIncome = mLedger.filter(le => le.type === 'income').reduce((s, le) => s + le.amount, 0);
      const ledgerExpense = mLedger.filter(le => le.type === 'expense').reduce((s, le) => s + le.amount, 0);

      const totalIncome = instCollected + downPayments + ledgerIncome;
      const totalExpense = ledgerExpense + productCost;
      const grossProfit = instProfit;
      const netPnL = totalIncome - totalExpense;

      return { instCollected, instProfit: Math.round(instProfit), downPayments, productCost, ledgerIncome, ledgerExpense, totalIncome, totalExpense, grossProfit: Math.round(grossProfit), netPnL };
    };

    const data = buildMonth(selMonth);
    const monthLabel = new Date(selMonth + '-01T00:00:00').toLocaleDateString('en', { month: 'long', year: 'numeric' });

    const trendData = months.map(m => ({ key: m, ...buildMonth(m) }));
    const maxNet = Math.max(...trendData.map(t => Math.abs(t.netPnL)), 1);

    const row = (label, ur, value, color, bold) => h('div', { style: { display: 'flex', justifyContent: 'space-between', padding: '10px 0', borderTop: '1px solid #f2eee2', alignItems: 'center' } },
      h('div', {},
        h('div', { style: { fontSize: 13, fontWeight: bold ? 700 : 500 } }, label),
        h('div', { className: 'ur', style: { fontSize: 11, color: '#7a7663' } }, ur),
      ),
      h('div', { className: 'mono', style: { fontSize: 15, fontWeight: 700, color: color || '#1a2b1f' } }, this.fmtPKR(value)),
    );

    return h('div', { className: 'screen', style: { maxWidth: 720 } },
      h('div', { style: { display: 'flex', gap: 8, overflowX: 'auto', marginBottom: 10, paddingBottom: 4 } },
        months.map(m => {
          const ml = new Date(m + '-01T00:00:00').toLocaleDateString('en', { month: 'short' });
          const isSel = m === selMonth;
          return h('button', { key: m, onClick: () => this.setState({ pnlMonth: m }), style: { padding: '8px 14px', borderRadius: 10, background: isSel ? '#0f6b4b' : '#f4f1e6', color: isSel ? '#fff' : '#3a4a3f', fontWeight: isSel ? 700 : 500, fontSize: 13, whiteSpace: 'nowrap', flexShrink: 0 } }, ml);
        }),
      ),
      h('div', { style: { display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 12, alignItems: 'center' } },
        h('span', { style: { fontSize: 11, color: '#7a7663', fontWeight: 600 } }, 'Accounts:'),
        ...accs.map(acc => {
          const active = selIds.includes(acc.id);
          return h('button', { key: acc.id, onClick: () => this.toggleReportAccount(acc.id), style: { padding: '4px 10px', borderRadius: 8, fontSize: 11, fontWeight: 600, background: active ? '#eaf5ee' : '#f4f1e6', color: active ? '#0f6b4b' : '#7a7663', border: '1px solid ' + (active ? '#0f6b4b' : '#ece8dc') } }, acc.emoji + ' ' + acc.name);
        }),
        allSelected ? null : h('button', { onClick: () => this.setState({ reportAccounts: null }), style: { padding: '4px 8px', borderRadius: 8, fontSize: 10, fontWeight: 600, background: '#fff', color: '#7a7663', border: '1px solid #ece8dc' } }, '✕ Reset'),
        h('button', { onClick: () => this.downloadReportPDF('monthly'), style: { marginLeft: 'auto', padding: '6px 12px', borderRadius: 8, fontSize: 12, fontWeight: 600, background: '#0f6b4b', color: '#fff', display: 'flex', alignItems: 'center', gap: 4 } }, '⬇ PDF'),
      ),
      h('div', { style: { textAlign: 'center', marginBottom: 16 } },
        h('div', { style: { fontSize: 12, fontWeight: 600, color: '#7a7663', textTransform: 'uppercase' } }, monthLabel),
        h('div', { className: 'mono', style: { fontSize: 32, fontWeight: 800, color: data.netPnL >= 0 ? '#0f6b4b' : '#b91c1c', marginTop: 4 } }, (data.netPnL >= 0 ? '+' : '-') + this.fmtPKR(Math.abs(data.netPnL))),
        h('div', { className: 'ur', style: { fontSize: 13, color: '#7a7663', marginTop: 2 } }, data.netPnL >= 0 ? 'خالص منافع' : 'خالص نقصان'),
      ),
      this.card([
        this.sectionHeader('Income', 'آمدنی'),
        row('Installments Collected', 'اقساط وصول', data.instCollected, '#0f6b4b'),
        row('Down Payments', 'ایڈوانس', data.downPayments, '#0f6b4b'),
        row('Other Income (Ledger)', 'دیگر آمدنی', data.ledgerIncome, '#0f6b4b'),
        h('div', { style: { display: 'flex', justifyContent: 'space-between', padding: '12px 0', borderTop: '2px solid #ece8dc', alignItems: 'center' } },
          h('div', { style: { fontWeight: 800, fontSize: 14 } }, 'Total Income'),
          h('div', { className: 'mono', style: { fontWeight: 800, fontSize: 17, color: '#0f6b4b' } }, this.fmtPKR(data.totalIncome)),
        ),
      ]),
      h('div', { style: { height: 12 } }),
      this.card([
        this.sectionHeader('Expenses', 'اخراجات'),
        row('Product Cost (Plans)', 'پلانز کی لاگت', data.productCost, '#b91c1c'),
        row('Expenses (Ledger)', 'لیجر اخراجات', data.ledgerExpense, '#b91c1c'),
        h('div', { style: { display: 'flex', justifyContent: 'space-between', padding: '12px 0', borderTop: '2px solid #ece8dc', alignItems: 'center' } },
          h('div', { style: { fontWeight: 800, fontSize: 14 } }, 'Total Expenses'),
          h('div', { className: 'mono', style: { fontWeight: 800, fontSize: 17, color: '#b91c1c' } }, this.fmtPKR(data.totalExpense)),
        ),
      ]),
      h('div', { style: { height: 12 } }),
      this.card([
        this.sectionHeader('Profitability', 'منافع'),
        row('Installment Markup Earned', 'قسط کا منافع', data.instProfit, '#a26a10'),
        h('div', { style: { display: 'flex', justifyContent: 'space-between', padding: '12px 0', borderTop: '2px solid #ece8dc', alignItems: 'center' } },
          h('div', {},
            h('div', { style: { fontWeight: 800, fontSize: 14 } }, 'Net P&L'),
            h('div', { className: 'ur', style: { fontSize: 12, color: '#7a7663' } }, 'خالص نفع نقصان'),
          ),
          h('div', { className: 'mono', style: { fontWeight: 800, fontSize: 20, color: data.netPnL >= 0 ? '#0f6b4b' : '#b91c1c' } }, (data.netPnL >= 0 ? '+' : '-') + this.fmtPKR(Math.abs(data.netPnL))),
        ),
      ]),
      h('div', { style: { height: 12 } }),
      this.card([
        this.sectionHeader('6-Month Trend', 'چھ ماہ کا رجحان'),
        h('div', { style: { display: 'flex', gap: 8, alignItems: 'flex-end', height: 160, paddingTop: 12 } },
          trendData.map(t => {
            const isSel = t.key === selMonth;
            const isPositive = t.netPnL >= 0;
            const barH = Math.max(4, Math.abs(t.netPnL) / maxNet * 120);
            const ml = new Date(t.key + '-01T00:00:00').toLocaleDateString('en', { month: 'short' });
            return h('div', { key: t.key, onClick: () => this.setState({ pnlMonth: t.key }), style: { flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4, cursor: 'pointer' } },
              h('div', { className: 'mono', style: { fontSize: 10, color: '#5a6a5f', fontWeight: 600 } }, t.netPnL >= 1000 || t.netPnL <= -1000 ? Math.round(t.netPnL / 1000) + 'k' : t.netPnL),
              h('div', { style: { width: '100%', maxWidth: 36, borderRadius: '6px 6px 0 0', height: barH + 'px', background: isPositive ? (isSel ? '#0f6b4b' : '#b6e2cc') : (isSel ? '#b91c1c' : '#fca5a5'), transition: 'height .3s' } }),
              h('div', { style: { fontSize: 11, fontWeight: isSel ? 700 : 500, color: isSel ? '#0f6b4b' : '#7a7663' } }, ml),
            );
          }),
        ),
      ]),
    );
  }

  renderAccounts() {
    const h = this.h;
    const accs = this.getAccounts();
    const allTx = this._buildTxList();
    const sel = this.state.selectedAccountId;
    const selAcc = sel ? accs.find(a => a.id === sel) : null;
    const selTx = sel ? allTx.filter(tx => tx.accountId === sel) : [];

    const accIds = new Set(accs.map(a => a.id));
    const noUdharLedger = this.activeLedger().filter(le => !le.udpiRef && le.category !== 'Udhar' && le.category !== 'Udhar Return' && !this._isPlanLedgerEntry(le));
    const gIncome = noUdharLedger.filter(le => le.type === 'income').reduce((s, le) => s + le.amount, 0);
    const gExpense = noUdharLedger.filter(le => le.type === 'expense').reduce((s, le) => s + le.amount, 0);
    const gExpNet = gIncome - gExpense;
    const planLedger = this.activeLedger().filter(le => this._isPlanLedgerEntry(le));
    const gPlanLedgerNet = planLedger.reduce((s, le) => s + (le.type === 'income' ? le.amount : -le.amount), 0);
    const allPaidSch = [];
    this.activePlans().forEach(pl => { (pl.schedule || []).forEach(s => { if (s.paid) allPaidSch.push(s); }); });
    const gPlanCollected = allPaidSch.reduce((s, x) => s + (x.amountPaid || x.amount || 0), 0) + gPlanLedgerNet;
    const unassignedPlan = allPaidSch.filter(s => !s.accountId || !accIds.has(s.accountId)).reduce((s, x) => s + (x.amountPaid || x.amount || 0), 0);
    const allUdpiActive = this.activeUdpiEntries().filter(u => !u.returned);
    const gLent = allUdpiActive.filter(u => u.direction === 'lent').reduce((s, u) => s + u.amount, 0);
    const gBorrowed = allUdpiActive.filter(u => u.direction === 'borrowed').reduce((s, u) => s + u.amount, 0);

    return h('div', { className: 'screen', style: { maxWidth: 720 } },
      h('div', { style: { display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8, marginBottom: 10 } },
        this.card([
          h('div', { style: { textAlign: 'center', padding: '4px 0' } },
            h('div', { style: { fontSize: 20, marginBottom: 2 } }, '💰'),
            h('div', { style: { fontSize: 9, fontWeight: 700, color: '#7a7663', textTransform: 'uppercase', letterSpacing: '0.04em' } }, 'Expenses'),
            h('div', { className: 'ur', style: { fontSize: 9, color: '#7a7663' } }, 'خرچے / آمدنی'),
            h('div', { className: 'mono', style: { fontSize: 17, fontWeight: 800, color: gExpNet >= 0 ? '#0f6b4b' : '#b91c1c', marginTop: 3 } }, (gExpNet >= 0 ? '+' : '') + this.fmtPKR(gExpNet)),
            h('div', { style: { fontSize: 8, color: '#7a7663', marginTop: 2 } }, 'In: ' + this.fmtPKR(gIncome)),
            h('div', { style: { fontSize: 8, color: '#7a7663' } }, 'Out: ' + this.fmtPKR(gExpense)),
          ),
        ]),
        this.card([
          h('div', { style: { textAlign: 'center', padding: '4px 0' } },
            h('div', { style: { fontSize: 20, marginBottom: 2 } }, '📋'),
            h('div', { style: { fontSize: 9, fontWeight: 700, color: '#7a7663', textTransform: 'uppercase', letterSpacing: '0.04em' } }, 'Plans'),
            h('div', { className: 'ur', style: { fontSize: 9, color: '#7a7663' } }, 'قسطیں وصول'),
            h('div', { className: 'mono', style: { fontSize: 17, fontWeight: 800, color: '#0f6b4b', marginTop: 3 } }, this.fmtPKR(gPlanCollected)),
            h('div', { style: { fontSize: 8, color: '#7a7663', marginTop: 2 } }, allPaidSch.length + ' payments'),
            unassignedPlan > 0 ? h('div', { style: { fontSize: 8, color: '#b45309' } }, this.fmtPKR(unassignedPlan) + ' unassigned') : null,
          ),
        ]),
        this.card([
          h('div', { style: { textAlign: 'center', padding: '4px 0' } },
            h('div', { style: { fontSize: 20, marginBottom: 2 } }, '🤝'),
            h('div', { style: { fontSize: 9, fontWeight: 700, color: '#7a7663', textTransform: 'uppercase', letterSpacing: '0.04em' } }, 'Udhar'),
            h('div', { className: 'ur', style: { fontSize: 9, color: '#7a7663' } }, 'ادھار بیلنس'),
            h('div', { className: 'mono', style: { fontSize: 17, fontWeight: 800, color: gLent > gBorrowed ? '#b91c1c' : '#0f6b4b', marginTop: 3 } }, this.fmtPKR(Math.abs(gBorrowed - gLent))),
            h('div', { style: { fontSize: 8, color: '#b91c1c', marginTop: 2 } }, 'Lent: ' + this.fmtPKR(gLent)),
            h('div', { style: { fontSize: 8, color: '#3b82f6' } }, 'Got: ' + this.fmtPKR(gBorrowed)),
          ),
        ]),
      ),
      h('div', { style: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8, marginTop: 4 } },
        h('div', {},
          h('div', { style: { fontWeight: 700, fontSize: 14, color: '#1a2b1f' } }, 'Accounts'),
          h('div', { className: 'ur', style: { fontSize: 11, color: '#7a7663' } }, 'اکاؤنٹس'),
        ),
        h('div', { style: { fontSize: 11, color: '#7a7663' } }, accs.length + ' accounts'),
      ),
      h('div', { style: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(200px,1fr))', gap: 10 } },
        ...accs.map(acc => {
          const eBal = this.accExpenseBal(acc.id);
          const pBal = this.accPlanBal(acc.id);
          const uBal = this.accUdharBal(acc.id);
          const isSelected = sel === acc.id;
          const hasAny = eBal !== 0 || pBal !== 0 || uBal !== 0;
          const balCard = (icon, label, amt, color, sub) => h('div', { style: { flex: 1, textAlign: 'center', padding: '6px 4px', background: '#fdfcf8', borderRadius: 8, border: '1px solid #f2eee2' } },
            h('div', { style: { fontSize: 14, marginBottom: 1 } }, icon),
            h('div', { style: { fontSize: 8, fontWeight: 700, color: '#7a7663', textTransform: 'uppercase', letterSpacing: '0.03em' } }, label),
            h('div', { className: 'mono', style: { fontSize: 13, fontWeight: 800, color, marginTop: 2 } }, this.fmtPKR(amt)),
            sub ? h('div', { style: { fontSize: 7, color: '#7a7663', marginTop: 1 } }, sub) : null,
          );
          return h('div', { key: acc.id, onClick: () => this.setState({ selectedAccountId: isSelected ? null : acc.id }), style: { cursor: 'pointer' } },
            this.card([
              h('div', { style: { display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 } },
                h('div', { style: { fontSize: 24, width: 40, height: 40, borderRadius: 10, background: isSelected ? '#0f6b4b' : '#eaf5ee', color: isSelected ? 'white' : undefined, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, transition: 'background .15s' } }, acc.emoji),
                h('div', { style: { flex: 1, minWidth: 0 } },
                  h('div', { style: { fontWeight: 700, fontSize: 14 } }, acc.name),
                  acc.nameUr ? h('div', { className: 'ur', style: { fontSize: 12, color: '#7a7663' } }, acc.nameUr) : null,
                ),
                isSelected ? h('div', { style: { fontSize: 11, color: '#0f6b4b', fontWeight: 600 } }, '▾ History') : h('div', { style: { fontSize: 11, color: '#7a7663' } }, '▸ Tap'),
              ),
              hasAny ? h('div', { style: { display: 'flex', gap: 6, marginBottom: 8 } },
                balCard('💰', 'Expenses', eBal, eBal >= 0 ? '#0f6b4b' : '#b91c1c'),
                balCard('📋', 'Plans', pBal, '#0f6b4b'),
                balCard('🤝', 'Udhar', uBal, uBal >= 0 ? '#3b82f6' : '#b91c1c'),
              ) : h('div', { style: { fontSize: 11, color: '#b5a78a', padding: '4px 0 8px', textAlign: 'center' } }, 'No transactions assigned'),
              h('div', { style: { display: 'flex', gap: 6, paddingTop: 8, borderTop: '1px solid #f2eee2' } },
                h('button', { onClick: (e) => { e.stopPropagation(); this.setState({ ledgerModal: { open: true, type: 'income', amount: '', accountId: acc.id, category: '', note: '', date: this.todayStr(), editId: null } }); }, style: { flex: 1, padding: '8px 0', borderRadius: 8, fontSize: 12, fontWeight: 600, background: '#eaf5ee', color: '#0f6b4b', border: '1px solid #d3e9dd' } }, '+ Add Money'),
                h('button', { onClick: (e) => { e.stopPropagation(); this.setState({ ledgerModal: { open: true, type: 'expense', amount: '', accountId: acc.id, category: '', note: '', date: this.todayStr(), editId: null } }); }, style: { flex: 1, padding: '8px 0', borderRadius: 8, fontSize: 12, fontWeight: 600, background: '#fef2f2', color: '#b91c1c', border: '1px solid #fecaca' } }, '- Withdraw'),
              ),
            ], isSelected ? { border: '2px solid #0f6b4b' } : {}),
          );
        }),
      ),
      selAcc ? h('div', { style: { marginTop: 12 } },
        this.card([
          h('div', { style: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 } },
            h('div', { style: { display: 'flex', alignItems: 'center', gap: 8 } },
              h('span', { style: { fontSize: 20 } }, selAcc.emoji),
              h('div', {},
                h('div', { style: { fontWeight: 700, fontSize: 15 } }, selAcc.name + ' History'),
                h('div', { className: 'ur', style: { fontSize: 12, color: '#7a7663' } }, 'لین دین کی تاریخ'),
              ),
            ),
            h('div', { style: { display: 'flex', alignItems: 'center', gap: 8 } },
              h('span', { className: 'mono', style: { fontSize: 13, fontWeight: 700, color: '#0f6b4b' } }, selTx.length + ' payments'),
              h('button', { type: 'button', onClick: e => { e.stopPropagation(); this.setState({ selectedAccountId: null }); }, style: { padding: '4px 10px', borderRadius: 6, background: '#f4f1e6', fontSize: 12, fontWeight: 600, color: '#3a4a3f' } }, '✕ Close'),
            ),
          ),
          ...this._renderTxList(selTx, accs, false),
        ]),
      ) : null,
      h('div', { style: { height: 12 } }),
      this.card([
        this.sectionHeader('All Transactions', 'تمام لین دین', h('span', { style: { fontSize: 12, color: '#7a7663' } }, allTx.length + ' total')),
        ...this._renderTxList(allTx.slice(0, 20), accs, true),
      ]),
      h('div', { style: { textAlign: 'center', padding: '16px 0' } },
        this.canUse('settings') && h('button', { type: 'button', onClick: () => this.go('settings'), style: { padding: '10px 20px', borderRadius: 10, background: '#f4f1e6', fontWeight: 600, fontSize: 13, color: '#3a4a3f' } }, '⚙ Manage Accounts in Settings'),
      ),
      this.renderLedgerModal(),
    );
  }

  renderAddCustomer() {
    const h = this.h;
    const nc = this.state.newCustomer;
    const step = this.state.addCustomerStep;
    const set = this.setNc;
    const inp = { width: '100%', border: '1px solid #ece8dc', borderRadius: 10, padding: '10px 12px', fontSize: 14, background: '#fdfcf8', outline: 'none' };
    const field = (label, ur, node, req) => h('div', {},
      h('div', { style: { fontSize: 12, fontWeight: 600, color: '#3a4a3f', marginBottom: 6, display: 'flex', gap: 6 } },
        h('span', {}, label, req ? h('span', { style: { color: '#a4362b' } }, ' *') : null),
        h('span', { className: 'ur', style: { color: '#7a7663', fontWeight: 400 } }, ur),
      ),
      node,
    );
    const stepper = h('div', { style: { display: 'flex', gap: 8, marginBottom: 24, alignItems: 'center' } },
      ['Personal', 'Address', 'Guarantor', 'Documents'].map((label, i) => {
        const n = i + 1; const active = step === n; const done = step > n;
        return h(React.Fragment, { key: n },
          h('button', { onClick: () => this.setState({ addCustomerStep: n }), style: { display: 'flex', alignItems: 'center', gap: 8, padding: '6px 10px', borderRadius: 20, background: active ? '#eaf5ee' : 'transparent', color: active || done ? '#0f6b4b' : '#7a7663', fontWeight: 600, fontSize: 12 } },
            h('div', { style: { width: 22, height: 22, borderRadius: '50%', background: active || done ? '#0f6b4b' : '#e7e2d2', color: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 11, fontWeight: 700 } }, done ? '✓' : n),
            label,
          ),
          i < 3 ? h('div', { style: { flex: 1, height: 1, background: '#ece8dc', maxWidth: 40 } }) : null,
        );
      }),
    );
    let content = null;
    if (step === 1) {
      content = h('div', { style: { display: 'grid', gap: 16 } },
        h('div', { style: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(220px,1fr))', gap: 12 } },
          field('Full Name', 'پورا نام', h('input', { value: nc.name, onChange: e => set('name', e.target.value), placeholder: 'Muhammad Ali', style: inp }), true),
          field('Name (Urdu)', 'اردو نام', h('input', { className: 'ur', value: nc.nameUr, onChange: e => set('nameUr', e.target.value), placeholder: 'محمد علی', style: { ...inp, textAlign: 'right' } })),
        ),
        h('div', { style: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(220px,1fr))', gap: 12 } },
          field("Father's Name", 'والد کا نام', h('input', { value: nc.fatherName, onChange: e => set('fatherName', e.target.value), style: inp })),
          field('Date of Birth', 'تاریخ پیدائش', h('input', { type: 'date', value: nc.dob, onChange: e => set('dob', e.target.value), style: inp })),
        ),
        h('div', { style: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(220px,1fr))', gap: 12 } },
          field('CNIC', 'شناختی کارڈ', h('input', { value: nc.cnic, onChange: e => set('cnic', e.target.value), placeholder: '35202-1234567-8', style: { ...inp, fontFamily: 'JetBrains Mono, monospace' } }), true),
          field('Mobile', 'موبائل نمبر', h('input', { value: nc.phone, onChange: e => set('phone', e.target.value), placeholder: '0300-1234567', style: inp }), true),
        ),
        h('div', { style: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(220px,1fr))', gap: 12 } },
          field('Alternate Phone', 'متبادل نمبر', h('input', { value: nc.altPhone, onChange: e => set('altPhone', e.target.value), placeholder: '042-1234567', style: inp })),
          field('Occupation', 'پیشہ', h('input', { value: nc.occupation, onChange: e => set('occupation', e.target.value), placeholder: 'Shopkeeper…', style: inp })),
        ),
        field('Monthly Income (Rs)', 'ماہانہ آمدنی', h('input', { type: 'number', value: nc.monthlyIncome, onChange: e => set('monthlyIncome', e.target.value), placeholder: '50000', style: inp })),
      );
    } else if (step === 2) {
      content = h('div', { style: { display: 'grid', gap: 16 } },
        field('Full Address', 'مکمل پتہ', h('textarea', { value: nc.address, onChange: e => set('address', e.target.value), rows: 3, placeholder: 'House 12, Street 5…', style: { ...inp, resize: 'vertical' } }), true),
        h('div', { style: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(220px,1fr))', gap: 12 } },
          field('Area / Locality', 'علاقہ', h('input', { value: nc.area, onChange: e => set('area', e.target.value), placeholder: 'Model Town', style: inp })),
          field('City', 'شہر', this.cityField(nc.city, v => set('city', v), inp)),
        ),
        field('Notes', 'اضافی معلومات', h('textarea', { value: nc.notes, onChange: e => set('notes', e.target.value), rows: 3, placeholder: 'Preferred collection day, landmarks…', style: { ...inp, resize: 'vertical' } })),
      );
    } else if (step === 3) {
      content = h('div', { style: { display: 'grid', gap: 16 } },
        h('div', { style: { background: '#fdf2d9', border: '1px solid #f0d894', borderRadius: 10, padding: 12, fontSize: 13, color: '#7a5100' } }, '⚠️ A guarantor is strongly recommended for plans above Rs 50,000.'),
        h('div', { style: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(220px,1fr))', gap: 12 } },
          field('Guarantor Name', 'ضامن کا نام', h('input', { value: nc.guarantorName, onChange: e => set('guarantorName', e.target.value), style: inp })),
          field('Relation', 'رشتہ', h('select', { value: nc.guarantorRelation, onChange: e => set('guarantorRelation', e.target.value), style: inp }, ['','Father','Brother','Uncle','Cousin','Friend','Colleague','Other'].map(r => h('option', { key: r, value: r }, r || 'Select…')))),
        ),
        h('div', { style: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(220px,1fr))', gap: 12 } },
          field('Guarantor Phone', 'ضامن کا فون', h('input', { value: nc.guarantorPhone, onChange: e => set('guarantorPhone', e.target.value), placeholder: '0300-0000000', style: inp })),
          field('Guarantor CNIC', 'ضامن کا شناختی کارڈ', h('input', { value: nc.guarantorCnic, onChange: e => set('guarantorCnic', e.target.value), placeholder: '35202-0000000-0', style: { ...inp, fontFamily: 'JetBrains Mono, monospace' } })),
        ),
      );
    } else {
      content = h('div', { style: { display: 'grid', gap: 16 } },
        h('div', { style: { fontSize: 13, color: '#5a6a5f' } }, "Upload copies of the customer's documents. You can add more later from their profile."),
        h('div', { style: { display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(220px,1fr))', gap: 10 } },
          [{ key: 'cnic_front', label: 'CNIC – Front', icon: '🪪' }, { key: 'cnic_back', label: 'CNIC – Back', icon: '🪪' }, { key: 'guarantor_cnic', label: 'Guarantor CNIC', icon: '🪪' }, { key: 'utility_bill', label: 'Utility Bill', icon: '⚡' }, { key: 'salary_slip', label: 'Salary Slip', icon: '💵' }, { key: 'photo', label: 'Customer Photo', icon: '📷' }, { key: 'signed_agreement', label: 'Signed Agreement', icon: '📄' }, { key: 'other', label: 'Other Document', icon: '📎' }].map(d =>
            h('label', { key: d.key, style: { display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 6, padding: 16, border: '1.5px dashed #d9d5c7', borderRadius: 12, background: '#fdfcf8', cursor: 'pointer', textAlign: 'center' } },
              h('div', { style: { fontSize: 24 } }, d.icon),
              h('div', { style: { fontSize: 12, fontWeight: 600, color: '#3a4a3f' } }, d.label),
              h('div', { style: { fontSize: 10, color: '#0f6b4b', fontWeight: 600, marginTop: 2 } }, '＋ Upload'),
              h('input', { type: 'file', accept: 'image/*,.pdf', multiple: true, onChange: e => this.addNcDoc(d.key, e.target.files), style: { display: 'none' } }),
            )),
        ),
        nc.documents.length > 0 ? h('div', {},
          h('div', { style: { fontSize: 12, fontWeight: 700, color: '#3a4a3f', marginBottom: 8, marginTop: 8 } }, 'Uploaded (' + nc.documents.length + ')'),
          h('div', { style: { display: 'flex', flexDirection: 'column', gap: 6 } },
            nc.documents.map((d, i) => h('div', { key: i, style: { display: 'flex', alignItems: 'center', gap: 10, padding: '8px 12px', background: '#eaf5ee', border: '1px solid #cfe0d5', borderRadius: 8 } },
              h('div', { style: { flex: 1, minWidth: 0 } },
                h('div', { style: { fontSize: 13, fontWeight: 600 } }, d.name),
                h('div', { style: { fontSize: 11, color: '#5a6a5f' } }, d.kind.replace(/_/g, ' ') + ' · ' + Math.round(d.size / 1024) + ' KB'),
              ),
              h('button', { onClick: () => this.removeNcDoc(i), style: { color: '#a4362b', fontSize: 12, fontWeight: 600 } }, 'Remove'),
            )),
          ),
        ) : null,
      );
    }
    return h('div', { onClick: this.closeAddCustomer, style: { position: 'fixed', inset: 0, background: 'rgba(26,43,31,0.55)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 50, padding: 20, backdropFilter: 'blur(4px)', overflow: 'auto' } },
      h('div', { onClick: e => e.stopPropagation(), style: { background: '#ffffff', borderRadius: 20, width: '100%', maxWidth: 720, maxHeight: '92vh', display: 'flex', flexDirection: 'column', animation: 'slideIn .2s ease' } },
        h('div', { style: { padding: '24px 28px 0', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12 } },
          h('div', {}, h('div', { style: { fontSize: 20, fontWeight: 800, letterSpacing: '-0.01em' } }, 'Add New Customer'), h('div', { className: 'ur', style: { fontSize: 14, color: '#7a7663' } }, 'نیا گاہک شامل کریں')),
          h('button', { onClick: this.closeAddCustomer, style: { width: 36, height: 36, borderRadius: 10, background: '#f4f1e6', fontSize: 18 } }, '✕'),
        ),
        h('div', { style: { padding: '20px 28px 0' } }, stepper),
        h('div', { style: { padding: '4px 28px 20px', overflowY: 'auto', flex: 1 } }, content),
        h('div', { style: { padding: '16px 28px', borderTop: '1px solid #ece8dc', display: 'flex', justifyContent: 'space-between', gap: 10, background: '#fdfcf8', borderRadius: '0 0 20px 20px' } },
          h('button', { onClick: () => step > 1 ? this.setState({ addCustomerStep: step - 1 }) : this.closeAddCustomer(), style: { padding: '10px 16px', borderRadius: 10, background: '#f4f1e6', fontWeight: 600, fontSize: 13, color: '#3a4a3f' } }, step > 1 ? '← Back' : 'Cancel'),
          h('div', { style: { fontSize: 12, color: '#7a7663', alignSelf: 'center' } }, 'Step ' + step + ' of 4'),
          step < 4
            ? h('button', { onClick: () => this.setState({ addCustomerStep: step + 1 }), style: { padding: '10px 20px', borderRadius: 10, background: '#0f6b4b', color: 'white', fontWeight: 700, fontSize: 13 } }, 'Continue →')
            : h('button', { onClick: this.saveNewCustomer, style: { padding: '10px 20px', borderRadius: 10, background: '#0f6b4b', color: 'white', fontWeight: 700, fontSize: 13 } }, '✓ Save Customer'),
        ),
      ),
    );
  }

  renderEditCustomerModal() {
    const h = this.h;
    const ec = this.state.editCustomerModal;
    if (!ec.open) return null;
    const step = ec.step || 1;
    const set = (k, v) => this.setState({ editCustomerModal: { ...this.state.editCustomerModal, [k]: v } });
    const inp = { width: '100%', border: '1px solid #ece8dc', borderRadius: 10, padding: '10px 12px', fontSize: 14, background: '#fdfcf8', outline: 'none' };
    const field = (label, ur, node, req) => h('div', {},
      h('div', { style: { fontSize: 12, fontWeight: 600, color: '#3a4a3f', marginBottom: 6, display: 'flex', gap: 6 } },
        h('span', {}, label, req ? h('span', { style: { color: '#a4362b' } }, ' *') : null),
        h('span', { className: 'ur', style: { color: '#7a7663', fontWeight: 400 } }, ur),
      ),
      node,
    );
    const stepper = h('div', { style: { display: 'flex', gap: 8, marginBottom: 24, alignItems: 'center' } },
      ['Personal', 'Address', 'Guarantor', 'Documents'].map((label, i) => {
        const n = i + 1; const active = step === n; const done = step > n;
        return h(React.Fragment, { key: n },
          h('button', { onClick: () => set('step', n), style: { display: 'flex', alignItems: 'center', gap: 8, padding: '6px 10px', borderRadius: 20, background: active ? '#eaf5ee' : 'transparent', color: active || done ? '#0f6b4b' : '#7a7663', fontWeight: 600, fontSize: 12 } },
            h('div', { style: { width: 22, height: 22, borderRadius: '50%', background: active || done ? '#0f6b4b' : '#e7e2d2', color: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 11, fontWeight: 700 } }, done ? '✓' : n),
            label,
          ),
          i < 3 ? h('div', { style: { flex: 1, height: 1, background: '#ece8dc', maxWidth: 40 } }) : null,
        );
      }),
    );
    const docs = ec.documents || [];
    const addDoc = (kind, files) => {
      const fs = Array.from(files || []).map(f => ({ name: f.name, kind, size: f.size, type: f.type }));
      set('documents', [...docs, ...fs]);
    };
    const removeDoc = (i) => set('documents', docs.filter((_, idx) => idx !== i));
    let content = null;
    if (step === 1) {
      content = h('div', { style: { display: 'grid', gap: 16 } },
        h('div', { style: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(220px,1fr))', gap: 12 } },
          field('Full Name', 'پورا نام', h('input', { value: ec.name, onChange: e => set('name', e.target.value), placeholder: 'Muhammad Ali', style: inp }), true),
          field('Name (Urdu)', 'اردو نام', h('input', { className: 'ur', value: ec.nameUr, onChange: e => set('nameUr', e.target.value), placeholder: 'محمد علی', style: { ...inp, textAlign: 'right' } })),
        ),
        h('div', { style: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(220px,1fr))', gap: 12 } },
          field("Father's Name", 'والد کا نام', h('input', { value: ec.fatherName, onChange: e => set('fatherName', e.target.value), style: inp })),
          field('Date of Birth', 'تاریخ پیدائش', h('input', { type: 'date', value: ec.dob, onChange: e => set('dob', e.target.value), style: inp })),
        ),
        h('div', { style: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(220px,1fr))', gap: 12 } },
          field('CNIC', 'شناختی کارڈ', h('input', { value: ec.cnic, onChange: e => set('cnic', e.target.value), placeholder: '35202-1234567-8', style: { ...inp, fontFamily: 'JetBrains Mono, monospace' } }), true),
          field('Mobile', 'موبائل نمبر', h('input', { value: ec.phone, onChange: e => set('phone', e.target.value), placeholder: '0300-1234567', style: inp }), true),
        ),
        h('div', { style: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(220px,1fr))', gap: 12 } },
          field('Alternate Phone', 'متبادل نمبر', h('input', { value: ec.altPhone, onChange: e => set('altPhone', e.target.value), placeholder: '042-1234567', style: inp })),
          field('Occupation', 'پیشہ', h('input', { value: ec.occupation, onChange: e => set('occupation', e.target.value), placeholder: 'Shopkeeper…', style: inp })),
        ),
        field('Monthly Income (Rs)', 'ماہانہ آمدنی', h('input', { type: 'number', value: ec.monthlyIncome, onChange: e => set('monthlyIncome', e.target.value), placeholder: '50000', style: inp })),
      );
    } else if (step === 2) {
      content = h('div', { style: { display: 'grid', gap: 16 } },
        field('Full Address', 'مکمل پتہ', h('textarea', { value: ec.address, onChange: e => set('address', e.target.value), rows: 3, placeholder: 'House 12, Street 5…', style: { ...inp, resize: 'vertical' } }), true),
        h('div', { style: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(220px,1fr))', gap: 12 } },
          field('Area / Locality', 'علاقہ', h('input', { value: ec.area, onChange: e => set('area', e.target.value), placeholder: 'Model Town', style: inp })),
          field('City', 'شہر', this.cityField(ec.city, v => set('city', v), inp)),
        ),
        field('Notes', 'اضافی معلومات', h('textarea', { value: ec.notes, onChange: e => set('notes', e.target.value), rows: 3, placeholder: 'Preferred collection day, landmarks…', style: { ...inp, resize: 'vertical' } })),
      );
    } else if (step === 3) {
      content = h('div', { style: { display: 'grid', gap: 16 } },
        h('div', { style: { background: '#fdf2d9', border: '1px solid #f0d894', borderRadius: 10, padding: 12, fontSize: 13, color: '#7a5100' } }, '⚠️ A guarantor is strongly recommended for plans above Rs 50,000.'),
        h('div', { style: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(220px,1fr))', gap: 12 } },
          field('Guarantor Name', 'ضامن کا نام', h('input', { value: ec.guarantorName, onChange: e => set('guarantorName', e.target.value), style: inp })),
          field('Relation', 'رشتہ', h('select', { value: ec.guarantorRelation, onChange: e => set('guarantorRelation', e.target.value), style: inp }, ['','Father','Brother','Uncle','Cousin','Friend','Colleague','Other'].map(r => h('option', { key: r, value: r }, r || 'Select…')))),
        ),
        h('div', { style: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(220px,1fr))', gap: 12 } },
          field('Guarantor Phone', 'ضامن کا فون', h('input', { value: ec.guarantorPhone, onChange: e => set('guarantorPhone', e.target.value), placeholder: '0300-0000000', style: inp })),
          field('Guarantor CNIC', 'ضامن کا شناختی کارڈ', h('input', { value: ec.guarantorCnic, onChange: e => set('guarantorCnic', e.target.value), placeholder: '35202-0000000-0', style: { ...inp, fontFamily: 'JetBrains Mono, monospace' } })),
        ),
      );
    } else {
      content = h('div', { style: { display: 'grid', gap: 16 } },
        h('div', { style: { fontSize: 13, color: '#5a6a5f' } }, "Upload copies of the customer's documents. You can add more later from their profile."),
        h('div', { style: { display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(220px,1fr))', gap: 10 } },
          [{ key: 'cnic_front', label: 'CNIC – Front', icon: '🪪' }, { key: 'cnic_back', label: 'CNIC – Back', icon: '🪪' }, { key: 'guarantor_cnic', label: 'Guarantor CNIC', icon: '🪪' }, { key: 'utility_bill', label: 'Utility Bill', icon: '⚡' }, { key: 'salary_slip', label: 'Salary Slip', icon: '💵' }, { key: 'photo', label: 'Customer Photo', icon: '📷' }, { key: 'signed_agreement', label: 'Signed Agreement', icon: '📄' }, { key: 'other', label: 'Other Document', icon: '📎' }].map(d =>
              h('label', { key: d.key, style: { display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 6, padding: 16, border: '1.5px dashed #d9d5c7', borderRadius: 12, background: '#fdfcf8', cursor: 'pointer', textAlign: 'center' } },
                h('div', { style: { fontSize: 24 } }, d.icon),
                h('div', { style: { fontSize: 12, fontWeight: 600, color: '#3a4a3f' } }, d.label),
                h('div', { style: { fontSize: 10, color: '#0f6b4b', fontWeight: 600, marginTop: 2 } }, '＋ Upload'),
                h('input', { type: 'file', accept: 'image/*,.pdf', multiple: true, onChange: e => addDoc(d.key, e.target.files), style: { display: 'none' } }),
              )),
        ),
        docs.length > 0 ? h('div', {},
          h('div', { style: { fontSize: 12, fontWeight: 700, color: '#3a4a3f', marginBottom: 8, marginTop: 8 } }, 'Uploaded (' + docs.length + ')'),
          h('div', { style: { display: 'flex', flexDirection: 'column', gap: 6 } },
            docs.map((d, i) => h('div', { key: i, style: { display: 'flex', alignItems: 'center', gap: 10, padding: '8px 12px', background: '#eaf5ee', border: '1px solid #cfe0d5', borderRadius: 8 } },
              h('div', { style: { flex: 1, minWidth: 0 } },
                h('div', { style: { fontSize: 13, fontWeight: 600 } }, d.name),
                h('div', { style: { fontSize: 11, color: '#5a6a5f' } }, d.kind.replace(/_/g, ' ') + ' · ' + Math.round(d.size / 1024) + ' KB'),
              ),
              h('button', { onClick: () => removeDoc(i), style: { color: '#a4362b', fontSize: 12, fontWeight: 600 } }, 'Remove'),
            )),
          ),
        ) : null,
      );
    }
    return h('div', { onClick: this.closeEditCustomer, style: { position: 'fixed', inset: 0, background: 'rgba(26,43,31,0.55)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 50, padding: 20, backdropFilter: 'blur(4px)', overflow: 'auto' } },
      h('div', { onClick: e => e.stopPropagation(), style: { background: '#ffffff', borderRadius: 20, width: '100%', maxWidth: 720, maxHeight: '92vh', display: 'flex', flexDirection: 'column', animation: 'slideIn .2s ease' } },
        h('div', { style: { padding: '24px 28px 0', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12 } },
          h('div', {}, h('div', { style: { fontSize: 20, fontWeight: 800 } }, '✎ Edit Customer'), h('div', { className: 'ur', style: { fontSize: 14, color: '#7a7663' } }, 'گاہک میں ترمیم')),
          h('button', { onClick: this.closeEditCustomer, style: { width: 36, height: 36, borderRadius: 10, background: '#f4f1e6', fontSize: 18 } }, '✕'),
        ),
        h('div', { style: { padding: '20px 28px 0' } }, stepper),
        h('div', { style: { padding: '4px 28px 20px', overflowY: 'auto', flex: 1 } }, content),
        h('div', { style: { padding: '16px 28px', borderTop: '1px solid #ece8dc', display: 'flex', justifyContent: 'space-between', gap: 10, background: '#fdfcf8', borderRadius: '0 0 20px 20px' } },
          h('div', { style: { display: 'flex', gap: 8 } },
            h('button', { onClick: () => this.deleteCustomer(ec.id), style: { padding: '10px 14px', borderRadius: 10, background: '#fdecea', color: '#a4362b', fontWeight: 600, fontSize: 13 } }, '🗑 Delete'),
            h('button', { onClick: () => step > 1 ? set('step', step - 1) : this.closeEditCustomer(), style: { padding: '10px 16px', borderRadius: 10, background: '#f4f1e6', fontWeight: 600, fontSize: 13, color: '#3a4a3f' } }, step > 1 ? '← Back' : 'Cancel'),
          ),
          h('div', { style: { fontSize: 12, color: '#7a7663', alignSelf: 'center' } }, 'Step ' + step + ' of 4'),
          step < 4
            ? h('button', { onClick: () => set('step', step + 1), style: { padding: '10px 20px', borderRadius: 10, background: '#0f6b4b', color: 'white', fontWeight: 700, fontSize: 13 } }, 'Continue →')
            : h('button', { onClick: this.saveEditCustomer, style: { padding: '10px 20px', borderRadius: 10, background: '#0f6b4b', color: 'white', fontWeight: 700, fontSize: 13 } }, '✓ Save Changes'),
        ),
      ),
    );
  }

  renderAddProductModal() {
    const h = this.h;
    const np = this.state.newProduct;
    const set = (k, v) => this.setState({ newProduct: { ...np, [k]: v } });
    const inp = { width: '100%', border: '1px solid #ece8dc', borderRadius: 10, padding: '10px 12px', fontSize: 14, background: '#fdfcf8', outline: 'none' };
    const field = (label, node) => h('div', {},
      h('div', { style: { fontSize: 12, fontWeight: 600, color: '#3a4a3f', marginBottom: 6 } }, label),
      node,
    );
    const emojis = ['📱','🏍️','📺','❄️','🧺','💻','📦','⚡','🔌','🎮','📷','🖨️'];
    return h('div', { onClick: this.closeAddProduct, style: { position: 'fixed', inset: 0, background: 'rgba(26,43,31,0.55)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 50, padding: 20, backdropFilter: 'blur(4px)' } },
      h('div', { onClick: e => e.stopPropagation(), style: { background: '#ffffff', borderRadius: 20, padding: 28, width: '100%', maxWidth: 480, animation: 'slideIn .2s ease' } },
        h('div', { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 } },
          h('div', {},
            h('div', { style: { fontSize: 18, fontWeight: 800 } }, '＋ Add Product'),
            h('div', { style: { fontSize: 12, color: '#7a7663', marginTop: 2 } }, 'New item for your catalog'),
          ),
          h('button', { onClick: this.closeAddProduct, style: { width: 34, height: 34, borderRadius: 9, background: '#f4f1e6', fontSize: 16 } }, '✕'),
        ),
        h('div', { style: { display: 'grid', gap: 14 } },
          h('div', { style: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 } },
            field('Product Name *', h('input', { value: np.name, onChange: e => set('name', e.target.value), placeholder: 'e.g. Samsung A35', style: inp })),
            field('Urdu Name', h('input', { className: 'ur', value: np.nameUr, onChange: e => set('nameUr', e.target.value), placeholder: 'سامسنگ', style: { ...inp, textAlign: 'right' } })),
          ),
          h('div', { style: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 } },
            field('Category', this.productCatField(np.category, v => set('category', v), inp)),
            field('Sale Price (Rs) *', h('input', { type: 'number', value: np.price, onChange: e => set('price', e.target.value), placeholder: '0', style: inp })),
          ),
          h('div', { style: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 } },
            field('Cost Price (Rs)', h('input', { type: 'number', value: np.costPrice, onChange: e => set('costPrice', e.target.value), placeholder: 'Purchase price', style: inp })),
            field('Opening Stock', h('input', { type: 'number', value: np.stock, onChange: e => set('stock', e.target.value), placeholder: '0', style: inp })),
          ),
          field('Icon', h('div', { style: { display: 'flex', gap: 8, flexWrap: 'wrap' } },
            emojis.map(em => h('button', { key: em, onClick: () => set('emoji', em), style: { width: 40, height: 40, borderRadius: 10, fontSize: 20, border: '2px solid ' + (np.emoji === em ? '#0f6b4b' : '#ece8dc'), background: np.emoji === em ? '#eaf5ee' : '#fdfcf8' } }, em))
          )),
        ),
        h('div', { style: { display: 'flex', gap: 10, marginTop: 24 } },
          h('button', { onClick: this.closeAddProduct, style: { flex: 1, padding: 12, borderRadius: 10, background: '#f4f1e6', fontWeight: 600 } }, 'Cancel'),
          h('button', { onClick: this.saveNewProduct, style: { flex: 2, padding: 12, borderRadius: 10, background: '#0f6b4b', color: 'white', fontWeight: 700 } }, '＋ Add to Catalog'),
        ),
      ),
    );
  }

  renderEditProductModal() {
    const h = this.h;
    const ep = this.state.editProductModal;
    if (!ep.open) return null;
    const set = (k, v) => this.setState({ editProductModal: { ...ep, [k]: v } });
    const inp = { width: '100%', border: '1px solid #ece8dc', borderRadius: 10, padding: '10px 12px', fontSize: 14, background: '#fdfcf8', outline: 'none' };
    const field = (label, labelUr, node) => h('div', {},
      h('div', { style: { fontSize: 12, fontWeight: 600, color: '#3a4a3f', marginBottom: 6 } }, label, labelUr ? h('span', { className: 'ur', style: { color: '#7a7663', marginLeft: 6 } }, labelUr) : null),
      node,
    );
    const emojis = ['📱','🏍️','📺','❄️','🧺','💻','📦','⚡','🔌','🎮','📷','🖨️'];
    const sold = this.activePlans().filter(pl => pl.productId === ep.id).length;
    return h('div', { onClick: this.closeEditProduct, style: { position: 'fixed', inset: 0, background: 'rgba(26,43,31,0.55)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 50, padding: 20, backdropFilter: 'blur(4px)' } },
      h('div', { onClick: e => e.stopPropagation(), style: { background: '#ffffff', borderRadius: 20, padding: 28, width: '100%', maxWidth: 480, animation: 'slideIn .2s ease', maxHeight: '90vh', overflowY: 'auto' } },
        h('div', { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 } },
          h('div', {},
            h('div', { style: { fontSize: 18, fontWeight: 800 } }, '✎ Edit Product'),
            h('div', { style: { fontSize: 12, color: '#7a7663', marginTop: 2 } }, 'پروڈکٹ میں ترمیم'),
          ),
          h('button', { onClick: this.closeEditProduct, style: { width: 34, height: 34, borderRadius: 9, background: '#f4f1e6', fontSize: 16 } }, '✕'),
        ),
        h('div', { style: { display: 'grid', gap: 14 } },
          h('div', { style: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 } },
            field('Product Name *', 'نام', h('input', { value: ep.name, onChange: e => set('name', e.target.value), placeholder: 'e.g. Samsung A35', style: inp })),
            field('Urdu Name', 'اردو نام', h('input', { className: 'ur', value: ep.nameUr, onChange: e => set('nameUr', e.target.value), placeholder: 'سامسنگ', style: { ...inp, textAlign: 'right' } })),
          ),
          h('div', { style: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 } },
            field('Category', 'قسم', this.productCatField(ep.category, v => set('category', v), inp)),
            field('Sale Price (Rs) *', 'فروخت قیمت', h('input', { type: 'number', value: ep.price, onChange: e => set('price', e.target.value), placeholder: '0', className: 'mono', style: inp })),
          ),
          h('div', { style: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 } },
            field('Cost Price (Rs)', 'خرید قیمت', h('input', { type: 'number', value: ep.costPrice, onChange: e => set('costPrice', e.target.value), placeholder: 'Purchase price', className: 'mono', style: inp })),
            field('Stock', 'اسٹاک', h('input', { type: 'number', value: ep.stock, onChange: e => set('stock', e.target.value), placeholder: '0', className: 'mono', style: inp })),
          ),
          field('Icon', 'آئیکن', h('div', { style: { display: 'flex', gap: 8, flexWrap: 'wrap' } },
            emojis.map(em => h('button', { key: em, onClick: () => set('emoji', em), style: { width: 40, height: 40, borderRadius: 10, fontSize: 20, border: '2px solid ' + (ep.emoji === em ? '#0f6b4b' : '#ece8dc'), background: ep.emoji === em ? '#eaf5ee' : '#fdfcf8' } }, em))
          )),
        ),
        h('div', { style: { display: 'flex', gap: 10, marginTop: 24 } },
          h('button', { onClick: () => this.deleteProduct(ep.id), style: { padding: '12px 16px', borderRadius: 10, background: '#fdecea', color: '#a4362b', fontWeight: 600, fontSize: 13 } }, '🗑 Delete'),
          h('button', { onClick: this.closeEditProduct, style: { flex: 1, padding: 12, borderRadius: 10, background: '#f4f1e6', fontWeight: 600 } }, 'Cancel'),
          h('button', { onClick: this.saveEditProduct, style: { flex: 2, padding: 12, borderRadius: 10, background: '#0f6b4b', color: 'white', fontWeight: 700 } }, '✓ Save Changes'),
        ),
        sold > 0 ? h('div', { style: { marginTop: 12, fontSize: 11, color: '#7a7663', textAlign: 'center' } }, 'Used in ' + sold + ' plan(s) — name/price changes won\'t affect existing plans') : null,
      ),
    );
  }

  renderPaymentModal() {
    const h = this.h;
    const ctx = this.state.paymentContext;
    if (!ctx) return null;
    const pl = this.state.plans.find(p => p.id === ctx.planId);
    const c = this._planCustomer(pl);
    const p = this._planProduct(pl);
    const s = pl.schedule.find(x => x.n === ctx.installmentN);
    const lateFee = this.computeLateFee(s, pl);
    const totalDue = s.amount + lateFee;
    return h('div', { onClick: this.closePayment, style: { position: 'fixed', inset: 0, background: 'rgba(26,43,31,0.55)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 50, padding: 20, backdropFilter: 'blur(4px)' } },
      h('div', { onClick: e => e.stopPropagation(), style: { background: '#ffffff', borderRadius: 20, padding: 28, width: '100%', maxWidth: 440, animation: 'slideIn .2s ease' } },
        h('div', { style: { display: 'flex', gap: 14, alignItems: 'center', marginBottom: 20 } },
          h('div', { style: { width: 52, height: 52, borderRadius: 14, background: c.color, display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, fontSize: 18, color: '#3a2f1a' } }, c.avatar),
          h('div', { style: { flex: 1 } },
            h('div', { style: { fontSize: 17, fontWeight: 700 } }, c.name),
            h('div', { style: { fontSize: 12, color: '#7a7663' } }, p.emoji + ' ' + p.name + ' · Installment ' + s.n + '/' + pl.months),
          ),
        ),
        h('div', { style: { background: '#fdfcf8', border: '1px solid #ece8dc', borderRadius: 14, padding: 20, textAlign: 'center', marginBottom: 20 } },
          h('div', { style: { display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6 } },
            h('span', { style: { fontSize: 11, color: '#7a7663', textTransform: 'uppercase', letterSpacing: '0.05em', fontWeight: 600 } }, 'Amount Received'),
            h('span', { className: 'ur', style: { fontSize: 12, color: '#0f6b4b', fontWeight: 600 } }, '(وصول شدہ رقم)'),
          ),
          h('div', { style: { display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, marginTop: 6 } },
            h('span', { className: 'mono', style: { fontSize: 20, fontWeight: 700, color: '#7a7663' } }, 'Rs'),
            h('input', { type: 'number', autoFocus: true, value: this.state.paymentAmount, onChange: e => this.setState({ paymentAmount: e.target.value }), className: 'mono', style: { fontSize: 36, fontWeight: 800, letterSpacing: '-0.02em', border: 'none', borderBottom: '2px solid #0f6b4b', background: 'transparent', outline: 'none', width: 160, textAlign: 'center', color: '#1a2b1f' } }),
          ),
          h('div', { style: { fontSize: 11, color: '#7a7663', marginTop: 6 } }, '✎ رقم تبدیل کر سکتے ہیں · Due ' + this.fmtDate(s.dueDate) + ' · Full: ' + this.fmtPKR(totalDue)),
          lateFee > 0 ? h('div', { style: { marginTop: 10, padding: '6px 10px', background: '#fdecea', color: '#a4362b', borderRadius: 8, fontSize: 12, display: 'inline-flex', alignItems: 'center', gap: 6 } },
            h('span', { className: 'mono', style: { fontWeight: 700 } }, this.fmtPKR(s.amount)), ' installment + ', h('span', { className: 'mono', style: { fontWeight: 700 } }, this.fmtPKR(lateFee)), ' late fee') : null,
        ),
        h('div', { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 } },
          h('div', { style: { fontSize: 12, fontWeight: 600, color: '#3a4a3f' } }, 'Receive in account'),
          h('div', { className: 'ur', style: { fontSize: 11, color: '#7a7663' } }, 'اکاؤنٹ منتخب کریں'),
        ),
        (() => { const accs = this.getAccounts(); return accs.length > 0
          ? h('div', { style: { display: 'grid', gridTemplateColumns: accs.length <= 3 ? 'repeat(' + accs.length + ',1fr)' : 'repeat(2,1fr)', gap: 8, marginBottom: 20 } },
              accs.map(acc => { const active = this.state.paymentAccountId === acc.id; return h('button', { type: 'button', key: acc.id, onClick: () => this.setState({ paymentAccountId: acc.id }), style: { padding: '10px 8px', borderRadius: 10, border: '1px solid ' + (active ? '#0f6b4b' : '#ece8dc'), background: active ? '#eaf5ee' : '#fdfcf8', fontSize: 12, fontWeight: 600, color: active ? '#0f6b4b' : '#3a4a3f', textAlign: 'center' } },
                h('div', { style: { fontSize: 16 } }, acc.emoji),
                h('div', { style: { marginTop: 2 } }, acc.name),
                h('div', { className: 'mono', style: { fontSize: 10, color: '#7a7663', marginTop: 2 } }, '📋 ' + this.fmtPKR(this.accPlanBal(acc.id))),
              ); }),
            )
          : h('div', { style: { padding: '12px 0', marginBottom: 20, color: '#7a7663', fontSize: 12 } }, 'No accounts set up. Add them in Settings → Payment Accounts.');
        })(),
        h('div', { style: { display: 'flex', gap: 10 } },
          h('button', { onClick: this.closePayment, style: { flex: 1, padding: 12, borderRadius: 10, background: '#f4f1e6', fontWeight: 600, color: '#3a4a3f' } }, 'Cancel'),
          h('button', { onClick: this.confirmPayment, style: { flex: 2, padding: 12, borderRadius: 10, background: '#0f6b4b', color: 'white', fontWeight: 700 } }, ctx.isEdit ? '✓ Update Payment' : '✓ Confirm Payment'),
        ),
      ),
    );
  }

  // Statements and reports: build a real PDF, then let the user send it
  // (phone share sheet → WhatsApp), download it, or view/print the page.
  _slipShop = () => {
    const st = this.state.settings || {};
    const slip = st.slip || {};
    const fallback = [{ role: 'Proprietor', name: st.ownerName || '', phone: st.shopPhone || '' }];
    return {
      name: (st.businessName || '').trim() || st.shopName || 'Installment Manager',
      tagline: slip.tagline || DEFAULT_TAGLINE,
      address: slip.address || st.city || '',
      contacts: Array.isArray(slip.contacts) ? slip.contacts : fallback,
      logoUrl: window.location.origin + '/logo-mark-white.png',
      photo: slip.photo || '',
      stamps: this._stampSets(),
    };
  };
  // One stamp per manager in the slip header (shop, address, proprietor, that
  // manager); lines the owner typed in Settings win, line by line.
  _autoStamps = () => {
    const st = this.state.settings || {};
    const slip = st.slip || {};
    const contacts = (Array.isArray(slip.contacts) ? slip.contacts : [{ role: 'Proprietor', name: st.ownerName || '', phone: st.shopPhone || '' }]).filter(c => c && c.name);
    const line = (c) => (c.role ? c.role + ': ' : '') + c.name + (c.phone ? ' ' + fmtPhone(c.phone) : '');
    const top = [(st.businessName || '').trim() || st.shopName || '', slip.address || st.city || ''];
    const first = (c) => String(c.name).trim().split(/\s+/)[0];
    const [prop, ...rest] = contacts;
    if (!prop) return [{ label: 'Stamp', lines: top }];
    // Managers first so their stamps keep the slots any Settings edits were saved in.
    return [...rest.map(c => ({ label: first(c), lines: [...top, line(prop), line(c)] })), { label: first(prop), lines: [...top, line(prop)] }];
  };
  _stampSets = () => {
    const custom = ((this.state.settings || {}).slip || {}).stamps;
    return this._autoStamps().map((a, k) => {
      const c = Array.isArray(custom) && custom[k] ? custom[k] : [];
      return { label: a.label, lines: a.lines.map((l, i) => (String(c[i] || '').trim() ? c[i] : l)).concat(c.slice(a.lines.length).filter(x => String(x || '').trim())) };
    });
  };
  _slipStamp = () => new Date().toLocaleString('en-GB', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });

  openPlanSlip = (planId) => {
    const pl = this.state.plans.find(x => x.id === planId);
    if (!pl) return;
    const c = this._planCustomer(pl);
    const p = this._planProduct(pl);
    const st = this.planStats(pl);
    const cat = p.category || '';
    const unit = (p.units || []).find(u => u && !u._deleted && u.planId === pl.id) || {};
    const sched = (pl.schedule || []).filter(Boolean).slice().sort((a, b) => a.n - b.n);
    const g = c.guarantor || {};
    const brand = p.brand && !String(p.name || '').toLowerCase().includes(String(p.brand).toLowerCase()) ? p.brand + ' ' : '';
    const no = pl.voucherNo || pl.id;
    const html = planSlipHtml({
      shop: this._slipShop(),
      no, date: this._planCreatedStr(pl), status: pl.status === 'completed' ? 'completed' : st.overdue.length ? 'overdue' : 'active',
      customer: { name: c.name, nameUr: c.nameUr, fatherName: c.fatherName, cnic: c.cnic, phone: c.phone, address: [c.address, c.area, c.city].filter(Boolean).join(', ') },
      itemType: cat === 'Mobile' ? 'mobile' : cat === 'Car' ? 'car' : (cat === 'Motorcycle' || cat === 'Bike') ? 'bike' : 'other',
      otherLabel: cat,
      kind: cat === 'Mobile' || cat === 'Tablet' ? 'phone' : this.isVehicleCat(cat) ? 'vehicle' : 'other',
      desc: brand + (p.name || ''), qty: 1, rate: st.total,
      ids: { imei1: pl.imei || unit.imei || '', imei2: unit.imei2 || '', serial: pl.serialNo || unit.serial || '', chassis: pl.chassisNo || '', engine: pl.engineNo || '' },
      plan: {
        totalBill: st.total, advance: pl.down || 0, balance: st.total - (pl.down || 0),
        count: sched.length, each: pl.monthly || (sched[0] && sched[0].amount) || 0,
        every: pl.frequency === 'days' ? this._freqDays(pl.frequencyDays) + ' days' : 'Monthly',
        firstDue: sched[0] && sched[0].dueDate, nextDue: st.next && st.next.dueDate,
        paid: st.paidAmount, paidCount: st.paid.length, remaining: st.remaining,
      },
      schedule: sched.map(s => ({ ...s, late: !s.paid && this.dayDiff(s.dueDate) < 0 })),
      guarantor: { name: g.name, phone: g.phone, cnic: g.cnic },
      soldBy: pl.soldBy, agreementAt: pl.agreement && pl.agreement.signedAt, generatedAt: this._slipStamp(),
    });
    this.openPdfSheet(html, { phone: c.phone, title: 'Bill ' + no + ' — ' + c.name, text: this._slipShop().name + ' — Installment bill ' + no + '\n' + c.name + ' · ' + (p.name || '') });
  };

  openUdharSlip = (entryId) => {
    const u = this.activeUdpiEntries().find(x => x.id === entryId);
    if (!u) return;
    const key = u.person.trim().toLowerCase();
    let bal = 0;
    this.activeUdpiEntries().forEach(x => {
      if (x.returned || x.person.trim().toLowerCase() !== key) return;
      const rem = x.amount - (x.returnedAmount || 0);
      bal += x.direction === 'lent' ? rem : -rem;
    });
    const acc = this.getAccounts().find(a => a.id === u.accountId);
    const no = 'UD-' + String(u.id).replace(/^ud_/, '').toUpperCase();
    const html = udharSlipHtml({
      shop: this._slipShop(), no, date: u.date, time: this._entryTime(u),
      person: u.person, phone: this._getUdharPersonPhone(u.person) || '',
      direction: u.direction, amount: u.amount, note: u.note, dueDate: u.dueDate,
      account: acc ? acc.name : '', category: u.category ? u.category.charAt(0).toUpperCase() + u.category.slice(1) : '',
      returnedAmount: u.returnedAmount || 0, returned: !!u.returned, partials: u.partialReturns || [],
      partyBalance: bal, photo: u.photo || '', generatedAt: this._slipStamp(),
    });
    this.openPdfSheet(html, { phone: this._getUdharPersonPhone(u.person), title: 'Udhar slip ' + no + ' — ' + u.person, text: this._slipShop().name + ' — Udhar slip ' + no + '\n' + u.person + ' · ' + this.fmtPKR(u.amount) });
  };

  openReceiptSlip = (r) => {
    if (!r || !r.plan || !r.installment) return;
    const st = this.planStats(r.plan);
    const html = receiptSlipHtml({
      shop: this._slipShop(), no: r.receiptNo, date: r.date,
      customer: { name: r.customer && r.customer.name, phone: r.customer && r.customer.phone },
      product: r.product && r.product.name, voucherNo: r.plan.voucherNo,
      n: r.installment.n, count: r.plan.schedule.length,
      amount: r.amountCollected != null ? r.amountCollected : r.installment.amount,
      lateFee: r.installment.lateFeeCharged || 0,
      account: String(r.accountName || '').replace(/^[^\p{L}\p{N}]+/u, ''),
      paid: st.paidAmount, paidCount: st.paid.length, remaining: st.remaining,
      next: st.next ? { dueDate: st.next.dueDate, amount: st.next.amount } : null,
      generatedAt: this._slipStamp(),
    });
    this.openPdfSheet(html, { phone: r.customer && r.customer.phone, title: 'Receipt ' + r.receiptNo + ' — ' + ((r.customer && r.customer.name) || ''), text: this._slipShop().name + ' — Payment receipt ' + r.receiptNo });
  };

  // A View / Print tab signed on its own page asks this tab to turn its HTML into a PDF.
  _onViewPdfRequest = async (e) => {
    if (e.origin !== window.location.origin || !e.data || e.data.type !== 'aqsat-view-pdf' || !e.source) return;
    const file = await htmlToPdfFile(String(e.data.html), String(e.data.name || 'document.pdf'));
    const dataUrl = await new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = rej; r.readAsDataURL(file); });
    e.source.postMessage({ type: 'aqsat-pdf', dataUrl }, window.location.origin);
  };

  openPdfSheet = async (baseHtml, { title, text, sigs, phone, stamp, copy, pics } = {}) => {
    if (!this._viewPdfListening) { window.addEventListener('message', this._onViewPdfRequest); this._viewPdfListening = true; }
    const name = safeFileName(title);
    let html = applySignatures(baseHtml, sigs);
    if (stamp != null) html = setStamp(html, stamp);
    if (copy) html = setCopyLabel(html, copy);
    html = addPictures(html, pics);
    if (this.state.pdfSheet && this.state.pdfSheet.viewUrl) URL.revokeObjectURL(this.state.pdfSheet.viewUrl);
    const viewUrl = URL.createObjectURL(new Blob([html], { type: 'text/html' }));
    this.setState({ pdfSheet: { busy: true, title: title || 'Document', viewUrl, text: text || '', phone: phone || '', baseHtml, sigs: sigs || {}, places: signPlaces(baseHtml), stamp: stamp == null ? null : stamp, stampList: stampLabels(baseHtml), copy: copy || copyLabelOf(baseHtml), pics: pics || [] } });
    try {
      const file = await htmlToPdfFile(html, name);
      if (!this.state.pdfSheet) return;
      let shareViewUrl = viewUrl;
      if (html.includes(SHARE_SLOT) || html.includes(WA_PDF_SLOT)) {
        const dataUrl = await new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = rej; r.readAsDataURL(file); });
        if (!this.state.pdfSheet) return;
        shareViewUrl = URL.createObjectURL(new Blob([withWaPdf(withShareButton(html, dataUrl, file.name, text), dataUrl, file.name, text)], { type: 'text/html' }));
        URL.revokeObjectURL(viewUrl);
      }
      this.setState({ pdfSheet: { ...this.state.pdfSheet, busy: false, file, canShare: canShareFile(file), viewUrl: shareViewUrl } });
    } catch (e) {
      console.error('PDF failed', e);
      if (!this.state.pdfSheet) return;
      this.setState({ pdfSheet: { ...this.state.pdfSheet, busy: false, error: true } });
    }
  };

  // Rebuild the open PDF with one thing changed (signature, stamp, copy, pictures).
  _redoPdf = (patch) => {
    const { baseHtml, title, text, phone, sigs, stamp, copy, pics } = this.state.pdfSheet;
    return this.openPdfSheet(baseHtml, { title, text, phone, sigs, stamp, copy, pics, ...patch });
  };
  _attachPictures = async (e) => {
    const files = Array.from(e.target.files || []);
    e.target.value = '';
    const added = [];
    for (const f of files) {
      try { added.push(await photoToJpeg(f)); } catch (err) { alert('Could not open this picture / تصویر نہیں کھلی: ' + f.name); }
    }
    if (added.length && this.state.pdfSheet) this._redoPdf({ pics: [...this.state.pdfSheet.pics, ...added] });
  };

  // Lines the owner keeps on the daily WhatsApp sheet. A line tied to an app
  // account shows that account's live balance; any other line is typed and the
  // last typed value is kept for next time.
  _reportLines = () => {
    const saved = (this.state.settings.dailyReport || {}).lines;
    if (Array.isArray(saved)) return saved;
    return this.getAccounts().map(a => ({ id: 'rl_' + a.id, label: a.name, group: 'Cash', accountId: a.id }));
  };
  _saveReportLines = (lines) => {
    this.setState({ settings: { ...this.state.settings, dailyReport: { ...(this.state.settings.dailyReport || {}), lines, updatedAt: new Date().toISOString() } } });
  };

  // Turns a typed line (a bank or wallet) into an app account. Today's typed
  // amount becomes its opening balance; payments and expenses put on that
  // account move it from then on.
  _lineToAccount = (l) => {
    const name = (l.label || '').trim();
    if (!name) { alert('Type a name for the line first'); return; }
    const existing = this.getAccounts().find(a => a.name.trim().toLowerCase() === name.toLowerCase());
    const opening = Number(l.amount) || 0;
    if (!existing && !confirm('Create account "' + name + '" with opening balance ' + this.fmtPKR(opening) + '?\n\nIt will then show in Collect / Ledger account lists, and this line will fill in by itself.')) return;
    const id = existing ? existing.id : 'acc_' + Date.now().toString(36);
    const accounts = existing ? (this.state.settings.accounts || []) : [...(this.state.settings.accounts || []), { id, name, nameUr: '', emoji: /easy|jazz|paisa|sada|nayapay/i.test(name) ? '📱' : /cash|wallet/i.test(name) ? '💵' : '🏦', balance: opening }];
    const lines = this._reportLines().map(x => (x.id === l.id ? { ...x, accountId: id } : x));
    this.setState({ settings: { ...this.state.settings, accounts, dailyReport: { ...(this.state.settings.dailyReport || {}), lines, updatedAt: new Date().toISOString() } } });
  };

  // Work on the sheet is the profit booked on plans sold that day, counted the
  // way the Reports "plan profit" chart counts it (report month wins).
  _planProfitDay = (pl) => {
    const created = this._planCreatedStr(pl);
    if (pl.reportMonth && pl.reportMonth !== created.slice(0, 7)) return pl.reportMonth + '-01';
    return created;
  };
  _planProfit = (pl) => Math.max(0, (pl.schedule || []).reduce((a, x) => a + (x.amount || 0), 0) - Math.max(0, (pl.total || 0) - (pl.down || 0)));

  _dailyReportData = (date) => {
    const add7 = new Date(date + 'T00:00:00'); add7.setDate(add7.getDate() + 7);
    const weekEnd = this._localDateStr(add7);
    const k = { dueToday: 0, receivedToday: 0, upcoming7: 0, overdue: 0, outstanding: 0, activePlans: 0, saleValue: 0, collected: 0 };
    this.activePlans().forEach(pl => {
      if (pl.status === 'active') k.activePlans++;
      const st = this.planStats(pl);
      k.outstanding += st.remaining;
      k.saleValue += st.total;
      k.collected += st.paidAmount;
      (pl.schedule || []).forEach(s => {
        const due = String(s.dueDate || '').slice(0, 10);
        if (s.paid) { if (String(s.paidDate || '').slice(0, 10) === date) k.receivedToday += this._cashPaid(s); return; }
        if (due === date) k.dueToday += s.amount;
        else if (due > date && due <= weekEnd) k.upcoming7 += s.amount;
        else if (due < date) k.overdue += s.amount;
      });
    });
    // The month table always shows the whole month up to today (or its last
    // day for a past month), whichever day is picked; the picked day is highlighted.
    const monthStart = date.slice(0, 8) + '01';
    const lastOfMonth = new Date(monthStart + 'T00:00:00'); lastOfMonth.setMonth(lastOfMonth.getMonth() + 1, 0);
    const monthEnd = [this._localDateStr(lastOfMonth), this.todayStr()].sort()[0];
    const byDay = {};
    for (let c = new Date(monthStart + 'T00:00:00'); this._localDateStr(c) <= monthEnd; c.setDate(c.getDate() + 1)) byDay[this._localDateStr(c)] = { date: this._localDateStr(c), work: 0, expenses: 0 };
    this.activePlans().forEach(pl => { const row = byDay[this._planProfitDay(pl)]; if (row) row.work += this._planProfit(pl); });
    // Expenses are the ledger net, as on the Ledger's "This month net" card.
    this.activeLedger().forEach(le => {
      const row = byDay[le.date];
      if (!row || le.udpiRef || le.category === 'Udhar' || le.category === 'Udhar Return' || this._isPlanLedgerEntry(le)) return;
      row.expenses += le.type === 'income' ? -le.amount : le.amount;
    });
    let run = 0;
    const month = Object.values(byDay).map(r => { run += r.work - r.expenses; return { ...r, cash: r.work - r.expenses, running: run }; });
    const monthTotal = month.reduce((a, r) => ({ work: a.work + r.work, expenses: a.expenses + r.expenses, cash: a.cash + r.cash }), { work: 0, expenses: 0, cash: 0 });
    const { work, expenses } = byDay[date];
    const lines = this._reportLines().map(l => ({ ...l, amount: l.accountId ? this.accountBalance(l.accountId) : (Number(l.amount) || 0) }));
    return {
      shop: this._slipShop(), date, no: date.replace(/-/g, '').slice(2),
      lines, day: { work, expenses, cash: work - expenses }, month, monthTotal, kpis: k,
      by: this.state.me && this.state.me.name, generatedAt: this._slipStamp(),
      time: new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }),
    };
  };

  renderDailyReport() {
    const h = this.h;
    const date = this.state.dailyReport.date;
    const d = this._dailyReportData(date);
    const lines = this._reportLines();
    const accs = this.getAccounts();
    const setLine = (id, patch) => this._saveReportLines(lines.map(l => (l.id === id ? { ...l, ...patch } : l)));
    const total = d.lines.reduce((a, l) => a + l.amount, 0);
    const inp = { border: '1px solid #e3dfd0', borderRadius: 8, padding: '8px 9px', fontSize: 13, background: '#fdfcf8', outline: 'none', minWidth: 0, width: '100%' };
    const close = () => this.setState({ dailyReport: null });
    const copy = () => {
      const text = dailyReportText(d);
      (navigator.clipboard ? navigator.clipboard.writeText(text) : Promise.reject()).then(() => this.setState({ dailyReport: { ...this.state.dailyReport, copied: true } }), () => window.prompt('Copy:', text));
    };
    const stat = (lbl, v, col) => h('div', { style: { flex: 1, minWidth: 90, background: '#f8f6ef', borderRadius: 10, padding: '8px 10px' } },
      h('div', { style: { fontSize: 10, fontWeight: 700, color: '#7a7663', textTransform: 'uppercase', letterSpacing: '0.05em' } }, lbl),
      h('div', { className: 'mono', style: { fontSize: 14, fontWeight: 700, color: col || '#1a2b1f', marginTop: 2 } }, this.fmtPKR(v)));
    return h('div', { role: 'dialog', 'aria-modal': true, 'aria-label': 'Daily report', onClick: e => { if (e.target === e.currentTarget) close(); }, style: { position: 'fixed', inset: 0, background: 'rgba(26,43,31,0.55)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 55, padding: 12 } },
      h('div', { style: { background: '#fff', borderRadius: 20, padding: 18, width: '100%', maxWidth: 560, maxHeight: '92vh', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 12 } },
        h('div', { style: { display: 'flex', alignItems: 'center', gap: 10 } },
          h('div', { style: { flex: 1 } },
            h('div', { style: { fontWeight: 800, fontSize: 17 } }, 'Daily report ', h('span', { className: 'ur', style: { fontWeight: 400, fontSize: 14, color: '#7a7663' } }, 'روزانہ رپورٹ')),
            h('div', { style: { fontSize: 12, color: '#7a7663' } }, 'The sheet sent to the WhatsApp group')),
          h('input', { type: 'date', value: date, max: this.todayStr(), onChange: e => e.target.value && this.setState({ dailyReport: { date: e.target.value } }), style: { ...inp, width: 150 } })),
        h('div', { style: { fontSize: 11, fontWeight: 800, letterSpacing: '0.08em', color: '#5f6b5a' } }, 'BALANCES'),
        ...lines.map(l => h('div', { key: l.id, style: { display: 'grid', gridTemplateColumns: '1.4fr 0.8fr 1.1fr 30px', gap: 6, alignItems: 'center' } },
          h('input', { value: l.label || '', onChange: e => setLine(l.id, { label: e.target.value }), placeholder: 'Name e.g. Meezan Bank', 'aria-label': 'Line name', style: { ...inp, color: reportLineColor(l), fontWeight: 700, borderLeft: '4px solid ' + reportLineColor(l) } }),
          h('select', { value: l.group || 'Cash', onChange: e => setLine(l.id, { group: e.target.value }), 'aria-label': 'Group', style: inp }, REPORT_GROUPS.map(g => h('option', { key: g, value: g }, g))),
          h('select', { value: l.accountId || '', onChange: e => setLine(l.id, { accountId: e.target.value || null }), 'aria-label': 'Source', style: { ...inp, display: accs.length ? '' : 'none' } },
            h('option', { value: '' }, 'Type amount'),
            accs.map(a => h('option', { key: a.id, value: a.id }, '= ' + a.name))),
          h('button', { onClick: () => this._saveReportLines(lines.filter(x => x.id !== l.id)), 'aria-label': 'Remove line', title: 'Remove', style: { height: 34, borderRadius: 8, background: '#fdecea', color: '#a4362b', fontWeight: 700 } }, '×'),
          l.accountId
            ? h('div', { className: 'mono', style: { gridColumn: '1 / 4', fontSize: 13, fontWeight: 700, color: reportLineColor(l), padding: '0 2px 4px' } }, this.fmtPKR(this.accountBalance(l.accountId)), h('span', { style: { fontFamily: 'inherit', fontWeight: 500, color: '#7a7663', fontSize: 11 } }, '  live balance from the app'))
            : h('input', { type: 'number', inputMode: 'numeric', value: l.amount == null ? '' : l.amount, onChange: e => setLine(l.id, { amount: e.target.value === '' ? null : parseFloat(e.target.value) }), placeholder: 'Amount (Rs)', 'aria-label': (l.label || 'Line') + ' amount', style: { ...inp, gridColumn: '1 / 3', fontFamily: "'JetBrains Mono', monospace", color: reportLineColor(l), fontWeight: 700 } }),
          l.accountId ? null : h('button', { onClick: () => this._lineToAccount(l), title: 'Make this a real account so its balance updates by itself', style: { gridColumn: '3 / 5', height: 34, borderRadius: 8, background: '#eaf5ee', color: '#0f6b4b', fontSize: 11.5, fontWeight: 700, border: '1px solid #b9dcc8' } }, '🏦 Make it an account'),
        )),
        h('button', { onClick: () => this._saveReportLines([...lines, { id: 'rl_' + Date.now().toString(36), label: '', group: 'Cash', accountId: null, amount: null }]), style: { alignSelf: 'flex-start', padding: '7px 12px', borderRadius: 8, background: '#f4f1e6', fontSize: 12, fontWeight: 700 } }, '+ Add line'),
        h('div', { style: { display: 'flex', gap: 6, flexWrap: 'wrap' } },
          ...REPORT_GROUPS.map(g => stat(g, d.lines.filter(l => l.group === g).reduce((a, l) => a + l.amount, 0))),
          stat('Total', total, '#0f6b4b')),
        h('div', { style: { fontSize: 11, fontWeight: 800, letterSpacing: '0.08em', color: '#5f6b5a', marginTop: 4 } }, 'THE DAY · WORK = PROFIT ON PLANS SOLD, EXPENSES = LEDGER NET'),
        h('div', { style: { display: 'flex', gap: 6, flexWrap: 'wrap' } }, stat('Work', d.day.work), stat('Expenses', -d.day.expenses, d.day.expenses > 0 ? '#a4362b' : '#0f6b4b'), stat('Cash', d.day.cash, '#0f6b4b')),
        d.month.length > 1 ? h('div', { style: { fontSize: 11, fontWeight: 800, letterSpacing: '0.08em', color: '#5f6b5a', marginTop: 4 } }, 'MONTH SO FAR · ' + d.month.length + ' DAYS') : null,
        d.month.length > 1 ? h('div', { style: { border: '1px solid #ece8dc', borderRadius: 12, overflow: 'hidden', flexShrink: 0 } },
          h('div', { style: { maxHeight: 260, overflowY: 'auto' } },
            h('table', { style: { width: '100%', borderCollapse: 'collapse', fontSize: 12 } },
              h('thead', {}, h('tr', { style: { background: '#f8f6ef', position: 'sticky', top: 0 } }, ['Date', 'Work', 'Expenses', 'Cash', 'Month cash'].map((t, i) => h('th', { key: t, style: { padding: '7px 8px', textAlign: i ? 'right' : 'left', fontSize: 10, color: '#7a7663', textTransform: 'uppercase', letterSpacing: '0.04em' } }, t)))),
              h('tbody', {}, d.month.slice().reverse().map(r => h('tr', { key: r.date, style: { borderTop: '1px solid #f2eee2', background: r.date === date ? '#eef4ef' : '#fff', fontWeight: r.date === date ? 700 : 400 } },
                h('td', { style: { padding: '6px 8px' } }, new Date(r.date + 'T00:00:00').toLocaleDateString('en', { day: '2-digit', month: 'short' })),
                h('td', { className: 'mono', style: { padding: '6px 8px', textAlign: 'right' } }, this.fmtPKR(r.work).replace('Rs ', '')),
                h('td', { className: 'mono', style: { padding: '6px 8px', textAlign: 'right', color: r.expenses > 0 ? '#a4362b' : '#0f6b4b' } }, r.expenses ? (r.expenses > 0 ? '−' : '+') + this.fmtPKR(Math.abs(r.expenses)).replace('Rs ', '') : '—'),
                h('td', { className: 'mono', style: { padding: '6px 8px', textAlign: 'right' } }, this.fmtPKR(r.cash).replace('Rs ', '')),
                h('td', { className: 'mono', style: { padding: '6px 8px', textAlign: 'right', color: '#0f6b4b' } }, this.fmtPKR(r.running).replace('Rs ', ''))))))),
          h('div', { style: { display: 'flex', justifyContent: 'space-between', padding: '8px 10px', background: '#f8f6ef', fontSize: 12, fontWeight: 700, borderTop: '1px solid #ece8dc' } },
            h('span', {}, 'Month: work ' + this.fmtPKR(d.monthTotal.work) + ' · ', h('span', { style: { color: '#a4362b' } }, 'exp ' + this.fmtPKR(-d.monthTotal.expenses))),
            h('span', { style: { color: '#0f6b4b' } }, 'Cash ' + this.fmtPKR(d.monthTotal.cash)))) : null,
        h('div', { style: { fontSize: 11, fontWeight: 800, letterSpacing: '0.08em', color: '#5f6b5a', marginTop: 4 } }, 'INSTALLMENTS'),
        h('div', { style: { display: 'flex', gap: 6, flexWrap: 'wrap' } }, stat('Sale value', d.kpis.saleValue), stat('Collected', d.kpis.collected, '#0f6b4b'), stat('Still to collect', d.kpis.outstanding)),
        h('div', { style: { display: 'flex', gap: 6, flexWrap: 'wrap' } }, stat('Due today', d.kpis.dueToday), stat('Upcoming 7d', d.kpis.upcoming7), stat('Overdue', d.kpis.overdue, '#a4362b')),
        date !== this.todayStr() ? h('div', { style: { fontSize: 11, color: '#a26a10' } }, 'Account balances and installment status are as of now, not the end of that day.') : null,
        h('div', { style: { display: 'flex', gap: 8, marginTop: 4 } },
          h('button', { onClick: () => this.openPdfSheet(dailyReportHtml(d), { title: 'Daily report ' + this.fmtDate(date) }), style: { flex: 2, height: 46, borderRadius: 12, background: '#0f6b4b', color: '#fff', fontWeight: 700, fontSize: 14 } }, '🧾 PDF / Send'),
          h('button', { onClick: copy, style: { flex: 1, height: 46, borderRadius: 12, background: '#f4f1e6', fontWeight: 700, fontSize: 13 } }, this.state.dailyReport.copied ? '✓ Copied' : 'Copy text'),
          h('button', { onClick: close, style: { flex: 1, height: 46, borderRadius: 12, background: '#fff', border: '1px solid #e3dfd0', fontWeight: 700, fontSize: 13 } }, 'Close')),
      ));
  }

  _signPad = React.createRef();

  renderSlipSign() {
    const h = this.h;
    const ps = this.state.pdfSheet;
    const place = this.state.slipSign;
    const cancel = () => this.setState({ slipSign: null });
    const done = () => {
      const v = this._signPad.current && this._signPad.current.value();
      if (!v) { alert('Sign in the box first. / پہلے دستخط کریں'); return; }
      this.setState({ slipSign: null });
      this._redoPdf({ sigs: { ...ps.sigs, [place.i]: v } });
    };
    const b = (label, onClick, primary) => h('button', { type: 'button', onClick, style: { flex: 1, height: 48, borderRadius: 12, border: primary ? 0 : '1px solid #e3dfd0', background: primary ? '#0f6b4b' : '#ffffff', color: primary ? '#ffffff' : '#1a2b1f', fontWeight: 800, fontSize: 15 } }, label);
    return h('div', { role: 'dialog', 'aria-modal': true, 'aria-label': 'Sign', style: { position: 'fixed', inset: 0, background: 'rgba(26,43,31,0.65)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 70, padding: 12 } },
      h('div', { style: { background: '#ffffff', borderRadius: 18, padding: 16, width: '100%', maxWidth: 640 } },
        h('div', { style: { fontWeight: 800, fontSize: 16, marginBottom: 8 } }, '✍️ ' + place.label + ' — sign here / یہاں دستخط کریں'),
        h(SignPad, { key: place.i, ref: this._signPad, height: 260 }),
        h('div', { style: { display: 'flex', gap: 8, marginTop: 8 } }, b('Cancel', cancel), b('Done ✓', done, true))));
  }

  renderPdfSheet() {
    const h = this.h;
    const ps = this.state.pdfSheet;
    const close = () => { if (ps.viewUrl) URL.revokeObjectURL(ps.viewUrl); this.setState({ pdfSheet: null }); };
    const send = async () => {
      try { await navigator.share({ files: [ps.file], title: ps.title, ...(ps.text ? { text: ps.text.slice(0, 900) } : {}) }); }
      catch (e) { if (e && e.name !== 'AbortError') downloadFile(ps.file); }
    };
    // WhatsApp (and WA Business) desktop apps aren't in the Windows share menu,
    // so on a computer: save the PDF, then open the chat for the file to be dropped in.
    const desktop = typeof navigator !== 'undefined' && !/Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent);
    const sendDesktopWa = () => {
      downloadFile(ps.file);
      const num = this._waPhone(ps.phone);
      const q = [num && 'phone=' + num, ps.text && 'text=' + encodeURIComponent(ps.text.slice(0, 900))].filter(Boolean).join('&');
      const a = document.createElement('a'); a.href = 'whatsapp://send' + (q ? '?' + q : ''); document.body.appendChild(a); a.click(); a.remove();
      this.setState({ pdfSheet: { ...ps, waHint: true } });
    };
    const viewUrl = ps.viewUrl;
    const btn = (label, onClick, primary, extra) => h('button', { type: 'button', onClick, style: { width: '100%', height: 48, borderRadius: 12, border: primary ? 0 : '1px solid #e3dfd0', background: primary ? '#0f6b4b' : '#ffffff', color: primary ? '#ffffff' : '#1a2b1f', fontWeight: 700, fontSize: 14, ...(extra || {}) } }, label);
    return h('div', { role: 'dialog', 'aria-modal': true, 'aria-label': 'Share PDF', onClick: e => { if (e.target === e.currentTarget && !ps.busy) close(); }, style: { position: 'fixed', inset: 0, background: 'rgba(26,43,31,0.55)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 60, padding: 16 } },
      h('div', { style: { background: '#ffffff', borderRadius: 20, padding: 22, width: '100%', maxWidth: 360, display: 'flex', flexDirection: 'column', gap: 10 } },
        h('div', { style: { display: 'flex', alignItems: 'center', gap: 10, marginBottom: 4 } },
          h('div', { style: { width: 40, height: 40, borderRadius: 12, background: '#eaf5ee', color: '#0f6b4b', display: 'flex', alignItems: 'center', justifyContent: 'center' } }, icon('file', 20)),
          h('div', { style: { flex: 1, minWidth: 0 } },
            h('div', { style: { fontWeight: 800, fontSize: 15, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' } }, ps.title),
            h('div', { style: { fontSize: 12, color: '#5f6b5a' } }, ps.busy ? 'Making PDF… / پی ڈی ایف بن رہی ہے' : ps.error ? 'Could not make the PDF. Use View / Print instead.' : 'PDF ready / پی ڈی ایف تیار ہے'))),
        (ps.stampList && ps.stampList.length) || ps.copy ? h('div', { style: { display: 'flex', flexWrap: 'wrap', gap: 6 } },
          ...(ps.stampList || []).map(sp => { const on = ps.stamp === sp.k; return h('button', { key: 'st' + sp.k, type: 'button', disabled: ps.busy, onClick: () => this._redoPdf({ stamp: on ? null : sp.k }),
            style: { flex: 1, minHeight: 40, borderRadius: 10, fontWeight: 800, fontSize: 13, border: '1.5px ' + (on ? 'solid' : 'dashed') + ' #2b45b8', background: on ? '#e9edfb' : '#ffffff', color: '#2b45b8' } }, (on ? '✓ ' : '🔵 ') + 'Stamp · ' + sp.label); }),
          ps.copy ? h('button', { type: 'button', disabled: ps.busy, onClick: () => this._redoPdf({ copy: ps.copy === 'Shop copy' ? (copyLabelOf(ps.baseHtml) === 'Shop copy' ? COPY_LABELS[0] : copyLabelOf(ps.baseHtml)) : 'Shop copy' }),
            style: { flex: 1, minHeight: 40, borderRadius: 10, fontWeight: 700, fontSize: 12.5, border: '1px solid #e3dfd0', background: '#ffffff', color: '#1a2b1f' } }, '📄 ' + ps.copy + ' ⇄') : null) : null,
        ps.places && ps.places.length ? h('div', { style: { display: 'flex', flexWrap: 'wrap', gap: 6 } },
          ps.places.map(pl => h('button', { key: pl.i, type: 'button', disabled: ps.busy, onClick: () => this.setState({ slipSign: pl }),
            style: { flex: '1 1 30%', minHeight: 40, padding: '6px 8px', borderRadius: 10, fontWeight: 700, fontSize: 12.5, border: ps.sigs[pl.i] ? '1px solid #bfe0cc' : '1.5px dashed #0f6b4b', background: ps.sigs[pl.i] ? '#eaf5ee' : '#ffffff', color: '#0f6b4b' } },
            (ps.sigs[pl.i] ? '✓ ' : '✍️ ') + pl.label))) : null,
        h('div', { style: { display: 'flex', flexWrap: 'wrap', gap: 6, alignItems: 'center' } },
          ps.pics.map((src, i) => h('div', { key: 'pic' + i, style: { position: 'relative', width: 52, height: 52 } },
            h('img', { src, alt: 'Picture ' + (i + 1), style: { width: 52, height: 52, objectFit: 'cover', borderRadius: 10, border: '1px solid #e3dfd0' } }),
            h('button', { type: 'button', disabled: ps.busy, 'aria-label': 'Remove picture ' + (i + 1), onClick: () => this._redoPdf({ pics: ps.pics.filter((_, j) => j !== i) }), style: { position: 'absolute', top: -6, right: -6, width: 24, height: 24, borderRadius: 12, background: '#a4362b', color: '#ffffff', fontSize: 12, fontWeight: 800, border: '2px solid #ffffff', padding: 0, lineHeight: 1 } }, '✕'))),
          h('label', { style: { flex: 1, minWidth: 120, minHeight: 44, borderRadius: 10, border: '1.5px dashed #a26a10', color: '#7a5100', background: '#fffaf0', fontWeight: 800, fontSize: 13, display: 'flex', alignItems: 'center', justifyContent: 'center', textAlign: 'center', cursor: 'pointer', opacity: ps.busy ? 0.5 : 1 } },
            ps.pics.length ? '📷 Add more' : '📷 Attach picture / تصویر لگائیں',
            h('input', { type: 'file', accept: 'image/*', multiple: true, disabled: ps.busy, 'aria-label': 'Attach picture', onChange: this._attachPictures, style: { display: 'none' } }))),
        ps.busy ? h('div', { style: { height: 6, borderRadius: 3, background: '#ece8dc', overflow: 'hidden' } }, h('div', { className: 'pdf-progress', style: { height: '100%', width: '40%', background: '#0f6b4b', borderRadius: 3 } })) : null,
        !ps.busy && ps.file && desktop ? btn('WhatsApp (laptop app) / واٹس ایپ', sendDesktopWa, true, { background: '#25D366' }) : null,
        ps.waHint ? h('div', { style: { fontSize: 12.5, lineHeight: 1.5, background: '#eaf5ee', color: '#0f6b4b', borderRadius: 10, padding: '8px 10px' } },
          'PDF saved to Downloads. In WhatsApp, drag it into the chat (or 📎 → Document → Downloads).', h('br'), 'پی ڈی ایف ڈاؤن لوڈ ہو گئی — واٹس ایپ چیٹ میں کھینچ کر ڈالیں') : null,
        !ps.busy && ps.file && ps.canShare ? btn(desktop ? 'Share… / شیئر' : 'Send PDF (WhatsApp…) / بھیجیں', send, !desktop, desktop ? null : { background: '#25D366' }) : null,
        !ps.busy && ps.file ? btn('Download PDF / ڈاؤن لوڈ', () => downloadFile(ps.file), !ps.canShare) : null,
        h('a', { href: viewUrl, target: '_blank', rel: 'opener', style: { display: 'flex', alignItems: 'center', justifyContent: 'center', height: 48, borderRadius: 12, border: '1px solid #e3dfd0', color: '#1a2b1f', fontWeight: 700, fontSize: 14, textDecoration: 'none' } }, 'View / Print'),
        btn(ps.busy ? 'Cancel' : 'Close', close, false, { border: 0, background: '#f4f1e6' }),
      ));
  }

  shareReceipt(r) {
    const amt = r.amountCollected != null ? r.amountCollected : (r.installment && r.installment.amount);
    const lines = [
      (this.state.settings.businessName || 'Aqsat') + ' — Payment Receipt',
      'Receipt #' + r.receiptNo + ' · ' + this.fmtDate(r.date),
      '',
      'Customer: ' + (r.customer ? r.customer.name : '—'),
      'Product: ' + (r.product ? r.product.name : '—'),
      'Installment: ' + (r.installment ? r.installment.n : '—') + ' / ' + (r.plan ? r.plan.months : '—'),
      'Received: ' + this.fmtPKR(amt),
    ];
    if (r.plan && r.plan.voucherNo) lines.push('Voucher: ' + r.plan.voucherNo);
    lines.push('', 'Shukriya!');
    const num = r.customer && r.customer.phone ? this._waPhone(r.customer.phone) : '';
    window.open('https://wa.me/' + (num || '') + '?text=' + encodeURIComponent(lines.join('\n')), '_blank');
  }

  renderReceipt() {
    const h = this.h;
    const r = this.state.receiptData;
    if (!r) return null;
    return h('div', { className: 'receipt-modal', onClick: this.closeReceipt, style: { position: 'fixed', inset: 0, background: 'rgba(26,43,31,0.55)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 50, padding: 20, backdropFilter: 'blur(4px)' } },
      h('div', { onClick: e => e.stopPropagation(), style: { background: '#ffffff', borderRadius: 20, padding: 28, width: '100%', maxWidth: 380, textAlign: 'center', animation: 'slideIn .2s ease' } },
        h('div', { style: { width: 64, height: 64, borderRadius: '50%', background: '#eaf5ee', color: '#0f6b4b', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 32, margin: '0 auto 16px' } }, '✓'),
        h('div', { style: { fontSize: 20, fontWeight: 800, letterSpacing: '-0.01em' } }, 'Payment Received'),
        h('div', { className: 'ur', style: { fontSize: 14, color: '#7a7663', marginTop: 2 } }, 'ادائیگی وصول ہوگئی'),
        h('div', { className: 'mono', style: { fontSize: 32, fontWeight: 800, color: '#0f6b4b', margin: '20px 0 4px' } }, this.fmtPKR(r.amountCollected != null ? r.amountCollected : r.installment.amount)),
        h('div', { style: { fontSize: 12, color: '#7a7663' } }, 'Receipt #' + r.receiptNo),
        h('div', { style: { textAlign: 'left', background: '#fdfcf8', border: '1px dashed #d9d5c7', borderRadius: 12, padding: 16, marginTop: 20, fontSize: 13 } },
          [['Customer', r.customer.name], ['Product', r.product.name], ['Installment', r.installment.n + ' / ' + r.plan.months], ['Account', r.accountName || '—'], ['Voucher', r.plan.voucherNo || '—'], ['Date', this.fmtDate(r.date)]].map(([l, v], i) =>
            h('div', { key: i, style: { display: 'flex', justifyContent: 'space-between', padding: '4px 0' } },
              h('span', { style: { color: '#7a7663' } }, l), h('span', { style: { fontWeight: 600 } }, v))),
        ),
        h('div', { style: { display: 'flex', gap: 8, marginTop: 20 } },
          h('button', { onClick: () => this.openReceiptSlip(r), style: { flex: 1, padding: 12, borderRadius: 10, background: '#f4f1e6', fontWeight: 600 } }, '🧾 Slip'),
          h('button', { onClick: () => this.shareReceipt(r), style: { flex: 1, padding: 12, borderRadius: 10, background: '#25D366', color: 'white', fontWeight: 600 } }, '💬 Share'),
          h('button', { onClick: this.closeReceipt, style: { flex: 1, padding: 12, borderRadius: 10, background: '#0f6b4b', color: 'white', fontWeight: 700 } }, 'Done'),
        ),
      ),
    );
  }

  renderEditModal() {
    const h = this.h;
    const em = this.state.editPlanModal;
    const pl = this.state.plans.find(p => p.id === em.planId);
    if (!pl) return null;
    const c = this._planCustomer(pl);
    const p = this._planProduct(pl);
    const setDraft = (k, v) => this.setState({ editPlanModal: { ...this.state.editPlanModal, [k]: v } });
    const updateInst = (n, field, val) => {
      setDraft('draftSchedule', em.draftSchedule.map(s => s.n === n ? { ...s, [field]: val } : s));
    };
    const inpStyle = { border: '1px solid #ece8dc', borderRadius: 8, padding: '6px 10px', fontSize: 13, background: '#fdfcf8', outline: 'none', boxSizing: 'border-box' };
    const isMobile = p && this.isPhoneCat(p.category);
    const isVehicle = p && this.isVehicleCat(p.category);
    const isElectrical = p && this.isElectricalCat(p.category);
    const overlay = { position: 'fixed', inset: 0, background: 'rgba(26,43,31,0.55)', display: 'flex', alignItems: 'flex-start', justifyContent: 'center', zIndex: 50, padding: '12px 16px', backdropFilter: 'blur(4px)', overflowY: 'auto' };
    if (!em.pinConfirmed) {
      return h('div', { onClick: this.closeEditPlan, style: { ...overlay, alignItems: 'center' } },
        h('div', { onClick: e => e.stopPropagation(), style: { background: '#fff', borderRadius: 20, padding: 28, width: '100%', maxWidth: 380, textAlign: 'center' } },
          h('div', { style: { fontSize: 36, marginBottom: 12 } }, '🔐'),
          h('div', { style: { fontSize: 18, fontWeight: 800, marginBottom: 4 } }, 'Confirm Save'),
          h('div', { className: 'ur', style: { fontSize: 14, color: '#7a7663', marginBottom: 24 } }, 'تبدیلیاں محفوظ کریں'),
          h('div', { style: { fontSize: 12, fontWeight: 600, color: '#3a4a3f', marginBottom: 8, textAlign: 'left' } }, 'Enter PIN to save changes ', h('span', { className: 'ur', style: { color: '#7a7663' } }, '— تصدیقی PIN')),
          // Same length as the app PIN (4–6 digits): a fixed 4 cut 6-digit PINs short, so the save always failed.
          h('input', { type: 'password', inputMode: 'numeric', maxLength: 6, placeholder: '•'.repeat(this._pinLength()), autoFocus: true, value: em.pinInput, onChange: e => setDraft('pinInput', e.target.value.replace(/\D/g, '').slice(0, 6)), onKeyDown: e => e.key === 'Enter' && this.submitEditPlanPin(), style: { width: '100%', textAlign: 'center', fontSize: 28, letterSpacing: 14, border: '2px solid #ece8dc', borderRadius: 10, padding: 10, outline: 'none', background: '#fdfcf8', fontFamily: 'monospace', boxSizing: 'border-box', marginBottom: 16 } }),
          h('div', { style: { display: 'flex', gap: 10 } },
            h('button', { onClick: this.closeEditPlan, style: { flex: 1, padding: 12, borderRadius: 10, background: '#f4f1e6', fontWeight: 600, color: '#3a4a3f' } }, 'Cancel'),
            h('button', { onClick: this.submitEditPlanPin, style: { flex: 1, padding: 12, borderRadius: 10, background: '#0f6b4b', color: 'white', fontWeight: 700 } }, '✓ Save'),
          ),
        ),
      );
    }
    return h('div', { onClick: this.closeEditPlan, style: overlay },
      h('div', { onClick: e => e.stopPropagation(), style: { background: '#fff', borderRadius: 20, width: '100%', maxWidth: 580, display: 'flex', flexDirection: 'column', maxHeight: '92vh', overflowY: 'auto', margin: 'auto' } },
        h('div', { style: { padding: '20px 22px 16px', borderBottom: '1px solid #ece8dc', position: 'sticky', top: 0, background: '#fff', borderRadius: '20px 20px 0 0', zIndex: 1 } },
          h('div', { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center' } },
            h('div', {},
              h('div', { style: { fontSize: 17, fontWeight: 800 } }, '✎ Edit Plan'),
              h('div', { className: 'ur', style: { fontSize: 12, color: '#7a7663' } }, 'پلان ترمیم'),
            ),
            h('button', { onClick: this.closeEditPlan, style: { width: 34, height: 34, borderRadius: 9, background: '#f4f1e6', fontSize: 15 } }, '✕'),
          ),
          h('div', { style: { marginTop: 12, display: 'flex', gap: 10, alignItems: 'center' } },
            h('div', { style: { width: 38, height: 38, borderRadius: 9, background: '#f4f1e6', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 18 } }, p ? p.emoji : '📦'),
            h('div', {},
              h('div', { style: { fontWeight: 700, fontSize: 14 } }, p ? p.name : '—'),
              h('div', { style: { fontSize: 12, color: '#7a7663' } }, c ? c.name : '—'),
              pl.voucherNo ? h('div', { className: 'mono', style: { fontSize: 11, color: '#7a7663', fontWeight: 600 } }, pl.voucherNo) : null,
            ),
          ),
        ),
        h('div', { style: { padding: '16px 22px', display: 'flex', flexDirection: 'column', gap: 16, flex: 1 } },
          h('div', { style: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 } },
            h('div', {},
              h('div', { style: { fontSize: 11, fontWeight: 700, color: '#3a4a3f', marginBottom: 5, textTransform: 'uppercase', letterSpacing: 0.5 } }, 'Customer ', h('span', { className: 'ur', style: { fontWeight: 400, color: '#7a7663', textTransform: 'none', letterSpacing: 0 } }, 'گاہک')),
              h('select', { value: em.draftCustomerId, onChange: e => setDraft('draftCustomerId', e.target.value), style: { ...inpStyle, width: '100%' } }, this.activeCustomers().map(cx => h('option', { key: cx.id, value: cx.id }, cx.name + ' · ' + cx.phone))),
            ),
            h('div', {},
              h('div', { style: { fontSize: 11, fontWeight: 700, color: '#3a4a3f', marginBottom: 5, textTransform: 'uppercase', letterSpacing: 0.5 } }, 'Product ', h('span', { className: 'ur', style: { fontWeight: 400, color: '#7a7663', textTransform: 'none', letterSpacing: 0 } }, 'مصنوعات')),
              h('select', { value: em.draftProductId, onChange: e => setDraft('draftProductId', e.target.value), style: { ...inpStyle, width: '100%' } }, this.activeProducts().map(px => h('option', { key: px.id, value: px.id }, px.name + ' — ' + this.fmtPKR(px.price)))),
            ),
          ),
          h('div', { style: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 } },
            h('div', {},
              h('div', { style: { fontSize: 11, fontWeight: 700, color: '#3a4a3f', marginBottom: 5, textTransform: 'uppercase', letterSpacing: 0.5 } }, 'Total Price ', h('span', { className: 'ur', style: { fontWeight: 400, color: '#7a7663', textTransform: 'none', letterSpacing: 0 } }, 'قیمت')),
              h('input', { type: 'number', value: em.draftTotal, onChange: e => setDraft('draftTotal', e.target.value), style: { ...inpStyle, width: '100%' } }),
            ),
            h('div', {},
              h('div', { style: { fontSize: 11, fontWeight: 700, color: '#3a4a3f', marginBottom: 5, textTransform: 'uppercase', letterSpacing: 0.5 } }, 'Down Payment ', h('span', { className: 'ur', style: { fontWeight: 400, color: '#7a7663', textTransform: 'none', letterSpacing: 0 } }, 'ایڈوانس')),
              h('input', { type: 'number', value: em.draftDown, onChange: e => setDraft('draftDown', e.target.value), style: { ...inpStyle, width: '100%' } }),
            ),
          ),
          (() => {
            const financed = Math.max(0, (parseFloat(em.draftTotal) || 0) - (parseFloat(em.draftDown) || 0));
            return h('div', { style: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 } },
              h('div', {},
                h('div', { style: { fontSize: 11, fontWeight: 700, color: '#3a4a3f', marginBottom: 5, textTransform: 'uppercase', letterSpacing: 0.5 } }, 'Profit Rs ', h('span', { className: 'ur', style: { fontWeight: 400, color: '#7a7663', textTransform: 'none', letterSpacing: 0 } }, 'منافع رقم')),
                h('input', { type: 'number', min: 0, value: em.draftInterestAmount, onChange: e => { const raw = e.target.value; const amt = parseFloat(raw) || 0; const pct = financed > 0 ? (amt / financed) * 100 : 0; this.setState({ editPlanModal: { ...this.state.editPlanModal, draftInterestAmount: raw, draftInterest: financed > 0 ? String(Math.round(pct * 100) / 100) : em.draftInterest } }); }, style: { ...inpStyle, width: '100%' } }),
              ),
              h('div', {},
                h('div', { style: { fontSize: 11, fontWeight: 700, color: '#3a4a3f', marginBottom: 5, textTransform: 'uppercase', letterSpacing: 0.5 } }, 'Markup % ', h('span', { className: 'ur', style: { fontWeight: 400, color: '#7a7663', textTransform: 'none', letterSpacing: 0 } }, 'منافع %')),
                h('input', { type: 'number', max: 100, min: 0, value: em.draftInterest, onChange: e => { const raw = e.target.value; const pct = Math.min(parseFloat(raw) || 0, 100); const amt = Math.round(financed * pct / 100); this.setState({ editPlanModal: { ...this.state.editPlanModal, draftInterest: (parseFloat(raw) > 100 ? '100' : raw), draftInterestAmount: financed > 0 ? String(amt) : em.draftInterestAmount } }); }, style: { ...inpStyle, width: '100%' } }),
              ),
            );
          })(),
          (() => {
            const financed = Math.max(0, (parseFloat(em.draftTotal) || 0) - (parseFloat(em.draftDown) || 0));
            const dAmt = parseFloat(em.draftInterestAmount);
            const profit = Math.max(0, (em.draftInterestAmount !== '' && !isNaN(dAmt)) ? dAmt : financed * Math.min(parseFloat(em.draftInterest) || 0, 100) / 100);
            const total2Pay = financed + profit;
            const paidSum = em.draftSchedule.filter(s => s.paid).reduce((a, s) => a + this._cashPaid(s), 0);
            const remain = Math.max(0, Math.round(total2Pay - paidSum));
            const installAmt = parseFloat(em.draftInstallmentAmount) || 0;
            let preview = 'Leave blank to split the balance equally';
            if (installAmt > 0 && remain > 0) {
              const full = Math.floor(remain / installAmt);
              const rem = remain - full * installAmt;
              preview = rem > 0
                ? (full > 0 ? this.fmtPKR(installAmt) + ' × ' + full + '  +  ' + this.fmtPKR(rem) + ' × 1' : this.fmtPKR(rem) + ' × 1')
                : this.fmtPKR(installAmt) + ' × ' + full;
            }
            return h('div', {},
              h('div', { style: { fontSize: 11, fontWeight: 700, color: '#3a4a3f', marginBottom: 5, textTransform: 'uppercase', letterSpacing: 0.5 } }, 'Installment Amount ', h('span', { className: 'ur', style: { fontWeight: 400, color: '#7a7663', textTransform: 'none', letterSpacing: 0 } }, 'قسط کی رقم')),
              h('input', { type: 'number', min: 0, value: em.draftInstallmentAmount, onChange: e => setDraft('draftInstallmentAmount', e.target.value), placeholder: 'e.g. 3000', style: { ...inpStyle, width: '100%' } }),
              h('div', { style: { marginTop: 6, background: '#eaf5ee', borderRadius: 8, padding: '7px 10px', fontSize: 12, color: '#0f6b4b', fontWeight: 600 } }, preview),
            );
          })(),
          h('div', { style: { display: 'grid', gridTemplateColumns: isMobile || isVehicle || isElectrical ? '1fr 1fr' : '1fr', gap: 10 } },
            h('div', {},
              h('div', { style: { fontSize: 11, fontWeight: 700, color: '#3a4a3f', marginBottom: 5, textTransform: 'uppercase', letterSpacing: 0.5 } }, 'Start Date ', h('span', { className: 'ur', style: { fontWeight: 400, color: '#7a7663', textTransform: 'none', letterSpacing: 0 } }, 'آغاز')),
              h('input', { type: 'date', value: em.draftStartDate, onChange: e => setDraft('draftStartDate', e.target.value), style: { ...inpStyle, width: '100%' } }),
            ),
            isMobile ? h('div', {},
              h('div', { style: { fontSize: 11, fontWeight: 700, color: '#3a4a3f', marginBottom: 5, textTransform: 'uppercase', letterSpacing: 0.5 } }, 'IMEI Number'),
              h('input', { value: em.draftImei, onChange: e => setDraft('draftImei', e.target.value), placeholder: '15-digit IMEI', style: { ...inpStyle, width: '100%', fontFamily: 'monospace' } }),
            ) : null,
            isVehicle ? h('div', {},
              h('div', { style: { fontSize: 11, fontWeight: 700, color: '#3a4a3f', marginBottom: 5, textTransform: 'uppercase', letterSpacing: 0.5 } }, 'Chassis No.'),
              h('input', { value: em.draftChassisNo, onChange: e => setDraft('draftChassisNo', e.target.value), placeholder: 'Chassis number', style: { ...inpStyle, width: '100%', fontFamily: 'monospace' } }),
            ) : null,
            isVehicle ? h('div', {},
              h('div', { style: { fontSize: 11, fontWeight: 700, color: '#3a4a3f', marginBottom: 5, textTransform: 'uppercase', letterSpacing: 0.5 } }, 'Engine No.'),
              h('input', { value: em.draftEngineNo, onChange: e => setDraft('draftEngineNo', e.target.value), placeholder: 'Engine number', style: { ...inpStyle, width: '100%', fontFamily: 'monospace' } }),
            ) : null,
            isElectrical ? h('div', {},
              h('div', { style: { fontSize: 11, fontWeight: 700, color: '#3a4a3f', marginBottom: 5, textTransform: 'uppercase', letterSpacing: 0.5 } }, 'Serial No.'),
              h('input', { value: em.draftSerialNo, onChange: e => setDraft('draftSerialNo', e.target.value), placeholder: 'Serial number', style: { ...inpStyle, width: '100%', fontFamily: 'monospace' } }),
            ) : null,
          ),
          h('div', {},
            h('div', { style: { fontSize: 11, fontWeight: 700, color: '#3a4a3f', marginBottom: 5, textTransform: 'uppercase', letterSpacing: 0.5 } }, 'Sold by ', h('span', { className: 'ur', style: { fontWeight: 400, color: '#7a7663', textTransform: 'none', letterSpacing: 0 } }, 'فروخت کنندہ')),
            this.sellerSelect(em.draftSoldBy, v => setDraft('draftSoldBy', v), { ...inpStyle, width: '100%' }),
          ),
          h('div', {},
            h('div', { style: { fontSize: 11, fontWeight: 700, color: '#3a4a3f', marginBottom: 5, textTransform: 'uppercase', letterSpacing: 0.5 } }, 'Notes ', h('span', { className: 'ur', style: { fontWeight: 400, color: '#7a7663', textTransform: 'none', letterSpacing: 0 } }, 'نوٹس')),
            h('textarea', { value: em.draftNotes, onChange: e => setDraft('draftNotes', e.target.value), placeholder: 'Any notes about this plan…', rows: 2, style: { ...inpStyle, width: '100%', resize: 'vertical' } }),
          ),
          h('div', {},
            h('div', { style: { fontSize: 11, fontWeight: 700, color: '#3a4a3f', marginBottom: 8, textTransform: 'uppercase', letterSpacing: 0.5 } }, 'Installment Schedule ', h('span', { className: 'ur', style: { fontWeight: 400, color: '#7a7663', textTransform: 'none', letterSpacing: 0 } }, 'قسط کی تفصیل')),
            h('div', { style: { display: 'flex', flexDirection: 'column', gap: 6 } },
              em.draftSchedule.map(s => s.paid
                ? h('div', { key: s.n, style: { display: 'flex', gap: 10, alignItems: 'center', padding: '8px 10px', background: '#eaf5ee', borderRadius: 8, opacity: 0.7 } },
                    h('div', { style: { width: 22, height: 22, borderRadius: 5, background: '#0f6b4b', color: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 10, fontWeight: 800, flexShrink: 0 } }, '✓'),
                    h('div', { style: { flex: 1, fontSize: 12, color: '#3a6a4f' } }, '#' + s.n + ' · ' + this.fmtDate(s.dueDate)),
                    h('div', { className: 'mono', style: { fontSize: 12, fontWeight: 700, color: '#0f6b4b' } }, this.fmtPKR(s.amountPaid || s.amount)),
                    h('div', { style: { fontSize: 10, background: '#0f6b4b', color: 'white', borderRadius: 4, padding: '1px 5px', fontWeight: 700 } }, 'PAID'),
                  )
                : h('div', { key: s.n, style: { display: 'flex', gap: 8, alignItems: 'center', padding: '8px 10px', background: '#fdfcf8', border: '1px solid #ece8dc', borderRadius: 8 } },
                    h('div', { style: { width: 22, height: 22, borderRadius: 5, background: '#f4f1e6', color: '#3a4a3f', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 10, fontWeight: 800, flexShrink: 0 } }, s.n),
                    h('input', { type: 'date', value: s.dueDate, onChange: e => updateInst(s.n, 'dueDate', e.target.value), style: { ...inpStyle, flex: 1, minWidth: 0, fontSize: 12, padding: '5px 8px' } }),
                    h('span', { style: { fontSize: 11, color: '#7a7663', flexShrink: 0 } }, 'Rs'),
                    h('input', { type: 'number', value: s.amount, onChange: e => updateInst(s.n, 'amount', parseFloat(e.target.value) || 0), style: { ...inpStyle, width: 90, textAlign: 'right', fontSize: 13, fontWeight: 700, padding: '5px 8px' } }),
                  )
              ),
            ),
          ),
        ),
        h('div', { style: { padding: '14px 22px', borderTop: '1px solid #ece8dc', display: 'flex', gap: 10, background: '#fdfcf8', borderRadius: '0 0 20px 20px', position: 'sticky', bottom: 0 } },
          h('button', { onClick: this.closeEditPlan, style: { flex: 1, padding: 12, borderRadius: 10, background: '#f4f1e6', fontWeight: 600, color: '#3a4a3f' } }, 'Cancel'),
          h('button', { onClick: this.confirmEditPlan, style: { flex: 2, padding: 12, borderRadius: 10, background: '#0f6b4b', color: 'white', fontWeight: 700, fontSize: 14 } }, '✓ Save Changes'),
        ),
      ),
    );
  }

  renderDeleteModal() {
    const h = this.h;
    const { planId } = this.state.deletePlanModal;
    const pl = this.state.plans.find(p => p.id === planId);
    if (!pl) return null;
    const c = this._planCustomer(pl);
    const p = this._planProduct(pl);
    return h('div', { onClick: this.closeDeletePlan, style: { position: 'fixed', inset: 0, background: 'rgba(26,43,31,0.55)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 50, padding: 20, backdropFilter: 'blur(4px)' } },
      h('div', { onClick: e => e.stopPropagation(), style: { background: '#ffffff', borderRadius: 20, padding: 28, width: '100%', maxWidth: 400, animation: 'slideIn .2s ease' } },
        h('div', { style: { fontSize: 36, textAlign: 'center', marginBottom: 12 } }, '🗑'),
        h('div', { style: { fontSize: 18, fontWeight: 800, textAlign: 'center', marginBottom: 2 } }, 'Delete Plan?'),
        h('div', { className: 'ur', style: { fontSize: 14, color: '#7a7663', textAlign: 'center', marginBottom: 20 } }, 'پلان ڈیلیٹ کریں؟'),
        h('div', { style: { background: '#fdfcf8', border: '1px solid #ece8dc', borderRadius: 12, padding: '14px 16px', marginBottom: 16 } },
          h('div', { style: { fontWeight: 700, fontSize: 15 } }, c ? c.name : '—'),
          h('div', { style: { color: '#7a7663', fontSize: 13, marginTop: 4 } }, p ? p.emoji + ' ' + p.name : '—'),
          pl.voucherNo ? h('div', { className: 'mono', style: { color: '#7a7663', fontSize: 12, marginTop: 4, fontWeight: 600 } }, pl.voucherNo) : null,
        ),
        h('div', { style: { background: '#fdecea', border: '1px solid #f5cac2', borderRadius: 10, padding: '10px 14px', fontSize: 12, color: '#a4362b', marginBottom: 20 } }, '⚠️ تمام ادائیگیوں کا ریکارڈ بھی ڈیلیٹ ہو جائے گا۔ یہ واپس نہیں ہو سکتا۔'),
        h('div', { style: { display: 'flex', gap: 10 } },
          h('button', { onClick: this.closeDeletePlan, style: { flex: 1, padding: 12, borderRadius: 10, background: '#f4f1e6', fontWeight: 600, color: '#3a4a3f' } }, 'Cancel'),
          h('button', { onClick: this.confirmDeletePlan, style: { flex: 1, padding: 12, borderRadius: 10, background: '#a4362b', color: 'white', fontWeight: 700 } }, '🗑 Delete'),
        ),
      ),
    );
  }

  renderPinModal() {
    const h = this.h;
    const pm = this.state.pinModal;
    if (!pm.open) return null;
    const pin = this.state.pinModalInput;
    const isReset = pm.isResetPin;
    const len = isReset ? (this.state.settings.resetPin || '').length || 6 : this.state.savedPin.length || 4;
    const dotColor = isReset ? '#a4362b' : '#0f6b4b';
    const dots = [];
    for (let i = 0; i < len; i++) dots.push(h('div', { key: i, style: { width: 18, height: 18, borderRadius: '50%', background: i < pin.length ? dotColor : 'transparent', border: '2px solid ' + (i < pin.length ? dotColor : '#c5c0b0'), transition: 'all .15s ease', transform: i === pin.length - 1 && pin.length > 0 ? 'scale(1.2)' : 'scale(1)' } }));
    const keys = [['1','2','3'],['4','5','6'],['7','8','9'],['','0','del']];
    const btnBase = { width: 72, height: 60, borderRadius: 14, border: '1px solid #ece8dc', background: '#fdfcf8', fontSize: 24, fontWeight: 600, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#1a2b1f', transition: 'background .1s', touchAction: 'manipulation', userSelect: 'none', WebkitTapHighlightColor: 'transparent' };
    return h('div', { onClick: this.closePinModal, style: { position: 'fixed', inset: 0, background: 'rgba(26,43,31,0.6)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 60, padding: 20, backdropFilter: 'blur(6px)' } },
      h('div', { onClick: e => e.stopPropagation(), style: { background: '#ffffff', borderRadius: 24, padding: '32px 24px 24px', width: '100%', maxWidth: 340, animation: 'slideIn .2s ease', textAlign: 'center' } },
        h('div', { style: { fontSize: 36, marginBottom: 8 } }, isReset ? '🛡️' : '🔐'),
        h('div', { style: { fontSize: 17, fontWeight: 800, marginBottom: 2, color: isReset ? '#a4362b' : '#1a2b1f' } }, isReset ? 'Enter Reset PIN' : 'Enter PIN'),
        h('div', { className: 'ur', style: { fontSize: 13, color: '#7a7663', marginBottom: 20 } }, isReset ? '6 ہندسوں کا ری سیٹ PIN درج کریں' : 'PIN درج کریں'),
        h('div', { style: { display: 'flex', justifyContent: 'center', gap: 14, marginBottom: 8 } }, ...dots),
        pm.error ? h('div', { style: { color: '#d93b3b', fontSize: 13, fontWeight: 600, marginTop: 8, marginBottom: 4 } }, pm.error) : h('div', { style: { height: 25 } }),
        h('div', { style: { display: 'flex', flexDirection: 'column', gap: 10, alignItems: 'center', marginTop: 12 } },
          ...keys.map((row, ri) => h('div', { key: ri, style: { display: 'flex', gap: 12 } },
            ...row.map(k => k === '' ? h('div', { key: 'blank', style: { width: 72, height: 60 } }) : h('button', { key: k, type: 'button', onClick: (e) => { e.stopPropagation(); this.pinModalKey(k); }, style: { ...btnBase, ...(k === 'del' ? { fontSize: 18, color: '#7a7663' } : {}) } }, k === 'del' ? '⌫' : k))
          ))
        ),
        h('button', { type: 'button', onClick: this.closePinModal, style: { marginTop: 18, background: 'none', border: 'none', color: '#7a7663', fontSize: 14, fontWeight: 600, cursor: 'pointer', padding: '8px 20px' } }, 'Cancel / منسوخ'),
      ),
    );
  }

  renderLogin() {
    const h = this.h;
    const { loginUser, loginPassword, loginError, loginBusy, loginRemember } = this.state;
    const inp = { width: '100%', border: '1.5px solid #ece8dc', borderRadius: 12, padding: '12px 14px', fontSize: 15, background: '#fdfcf8', outline: 'none', boxSizing: 'border-box', marginBottom: 10 };
    const onKey = e => { if (e.key === 'Enter') this.signIn(); };
    return h('div', { style: { minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#f7f5ef', padding: 16 } },
      h(Head, {}, h('title', {}, 'Sign in — Aqsat')),
      h('div', { style: { width: '100%', maxWidth: 360, background: '#fff', borderRadius: 20, padding: 24, border: '1px solid #ece8dc' } },
        h('div', { style: { width: 52, height: 52, borderRadius: 14, background: '#0f6b4b', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'white', margin: '0 auto 12px' } }, h('img', { src: '/logo-mark-white.svg', alt: 'Aqsat', style: { width: '100%', height: '100%', padding: 8, boxSizing: 'border-box' } })),
        h('div', { style: { fontSize: 20, fontWeight: 800, textAlign: 'center', color: '#1a2b1f' } }, 'Aqsat'),
        h('div', { style: { fontSize: 13, color: '#7a7663', textAlign: 'center', marginBottom: 20 } }, 'Sign in to your shop / سائن ان کریں'),
        h('input', { type: 'text', autoCapitalize: 'none', autoCorrect: 'off', spellCheck: false, autoComplete: 'username', placeholder: 'Username / یوزر نیم', value: loginUser, onChange: e => this.setState({ loginUser: e.target.value, loginError: '' }), onKeyDown: onKey, style: inp }),
        h('input', { type: 'password', autoComplete: 'current-password', placeholder: 'Password / پاس ورڈ', value: loginPassword, onChange: e => this.setState({ loginPassword: e.target.value, loginError: '' }), onKeyDown: onKey, style: inp }),
        h('label', { style: { display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, color: '#5a6a5f', marginBottom: 12, cursor: 'pointer', userSelect: 'none' } },
          h('input', { type: 'checkbox', checked: loginRemember, onChange: e => this.setState({ loginRemember: e.target.checked }), style: { width: 16, height: 16 } }),
          'Save login on this device / اس ڈیوائس پر محفوظ کریں',
        ),
        loginError ? h('div', { style: { color: '#b91c1c', fontSize: 13, fontWeight: 600, marginBottom: 10, textAlign: 'center' } }, loginError) : null,
        h('button', { onClick: this.signIn, disabled: loginBusy, style: { width: '100%', padding: 13, borderRadius: 12, background: loginBusy ? '#7a7663' : '#0f6b4b', color: 'white', fontWeight: 700, fontSize: 15, border: 'none', cursor: loginBusy ? 'wait' : 'pointer' } }, loginBusy ? 'Signing in…' : 'Sign in'),
      ),
    );
  }

  renderStaffConfirm() {
    const h = this.h;
    const sc = this.state.staffConfirm;
    const len = this._staffPinLen();
    const keys = [['1','2','3'],['4','5','6'],['7','8','9'],['','0','del']];
    const btnBase = { width: 72, height: 60, borderRadius: 14, border: '1px solid #ece8dc', background: '#fdfcf8', fontSize: 24, fontWeight: 600, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#1a2b1f', touchAction: 'manipulation', userSelect: 'none', WebkitTapHighlightColor: 'transparent' };
    return h('div', { style: { position: 'fixed', inset: 0, background: 'rgba(26,43,31,0.6)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 200, padding: 20, backdropFilter: 'blur(6px)' } },
      h('div', { style: { background: '#ffffff', borderRadius: 24, padding: '28px 24px 20px', width: '100%', maxWidth: 340, textAlign: 'center' } },
        h('div', { style: { fontSize: 34, marginBottom: 6 } }, '🔐'),
        h('div', { style: { fontSize: 17, fontWeight: 800, color: '#1a2b1f' } }, 'Confirm with your PIN'),
        h('div', { className: 'ur', style: { fontSize: 13, color: '#7a7663', marginTop: 2, marginBottom: 18 } }, 'یہ تبدیلی محفوظ کرنے کے لیے اپنا PIN درج کریں'),
        h('div', { style: { display: 'flex', justifyContent: 'center', gap: 14, marginBottom: 6 } },
          ...Array.from({ length: len }, (_, i) => h('div', { key: i, style: { width: 18, height: 18, borderRadius: '50%', background: i < sc.input.length ? '#0f6b4b' : 'transparent', border: '2px solid ' + (i < sc.input.length ? '#0f6b4b' : '#c5c0b0') } }))),
        h('div', { style: { minHeight: 22, color: '#d93b3b', fontSize: 13, fontWeight: 600, marginTop: 6 } }, sc.busy ? h('span', { style: { color: '#7a7663' } }, 'Checking…') : sc.error),
        h('div', { style: { display: 'flex', flexDirection: 'column', gap: 10, alignItems: 'center', marginTop: 8 } },
          ...keys.map((row, ri) => h('div', { key: ri, style: { display: 'flex', gap: 12 } },
            ...row.map(k => k === '' ? h('div', { key: 'blank', style: { width: 72, height: 60 } }) : h('button', { key: k, type: 'button', onClick: () => this.staffConfirmKey(k), style: { ...btnBase, ...(k === 'del' ? { fontSize: 18, color: '#7a7663' } : {}) } }, k === 'del' ? '⌫' : k))))),
        h('button', { type: 'button', onClick: () => this._endStaffConfirm(false), style: { marginTop: 16, padding: '10px 16px', borderRadius: 10, background: '#f4f1e6', color: '#a4362b', fontWeight: 700, fontSize: 13, width: '100%' } }, 'Cancel — undo this change'),
      ),
    );
  }

  renderPinLock() {
    const h = this.h;
    const pin = this.state.enteredPin;
    const len = this._pinLength();
    const dots = [];
    for (let i = 0; i < len; i++) dots.push(h('div', { key: i, style: { width: 18, height: 18, borderRadius: '50%', background: i < pin.length ? '#0f6b4b' : 'transparent', border: i < pin.length ? '2px solid #0f6b4b' : '2px solid #c5c0b0', transition: 'all .15s ease', transform: i === pin.length - 1 && pin.length > 0 ? 'scale(1.2)' : 'scale(1)' } }));
    const keys = [['1','2','3'],['4','5','6'],['7','8','9'],['','0','del']];
    const btnBase = { width: 76, height: 64, borderRadius: 16, border: '1px solid #ece8dc', background: '#fdfcf8', fontSize: 26, fontWeight: 600, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#1a2b1f', transition: 'background .1s', touchAction: 'manipulation', userSelect: 'none', WebkitTapHighlightColor: 'transparent' };
    return h('div', { style: { minHeight: '100vh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', background: '#f7f5ef' } },
      h('div', { style: { textAlign: 'center', width: '100%', maxWidth: 360, padding: '0 12px' } },
        h('div', { style: { width: 56, height: 56, borderRadius: 16, background: '#0f6b4b', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'white', margin: '0 auto 16px' } }, h('img', { src: '/logo-mark-white.svg', alt: 'Aqsat', style: { width: '100%', height: '100%', padding: 8, boxSizing: 'border-box' } })),
        h('div', { style: { fontSize: 22, fontWeight: 800, marginBottom: 2, color: '#1a2b1f' } }, 'Aqsat'),
        h('div', { style: { fontSize: 13, color: '#7a7663', marginBottom: 28 } }, 'Enter PIN to unlock / PIN درج کریں'),
        h('div', { style: { display: 'flex', justifyContent: 'center', gap: 16, marginBottom: 10 } }, ...dots),
        this.state.pinLockError ? h('div', { style: { color: '#d93b3b', fontSize: 13, fontWeight: 600, marginTop: 8, marginBottom: 4, animation: 'shake .3s ease' } }, typeof this.state.pinLockError === 'string' ? this.state.pinLockError : 'Wrong PIN / غلط PIN') : h('div', { style: { height: 25 } }),
        h('div', { style: { display: 'flex', flexDirection: 'column', gap: 12, alignItems: 'center', marginTop: 16 } },
          ...keys.map((row, ri) => h('div', { key: ri, style: { display: 'flex', gap: 12 } },
            ...row.map(k => k === '' ? h('div', { key: 'blank', style: { width: 76, height: 64 } }) : h('button', { key: k, type: 'button', onClick: () => this.pinLockKey(k), style: { ...btnBase, ...(k === 'del' ? { fontSize: 20, color: '#7a7663' } : {}) } }, k === 'del' ? '⌫' : k))
          ))
        ),
        this._isStaff() ? h('div', { style: { marginTop: 22, fontSize: 13, color: '#7a7663' } },
          (this.state.me.name || '') + ' · ',
          h('button', { type: 'button', onClick: this.signOut, style: { background: 'none', border: 'none', color: '#0f6b4b', fontWeight: 700, cursor: 'pointer', fontSize: 13 } }, 'Sign out'),
          h('div', { style: { fontSize: 12, marginTop: 4 } }, 'Forgot your PIN? Ask the owner to reset it.')) : null,
      ),
    );
  }

  // ─── main layout ───
  render() {
    if (typeof window !== 'undefined' && (this.state.customers || this.state.authUser === null)) window.__aqsatReady = true;
    if (!this._isDemo && this.state.authUser === null) return this.renderLogin();
    if (!this.state.customers) {
      return (
        <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#f7f5ef' }}>
          <Head><title>Aqsat — Installment Manager</title></Head>
          <div style={{ textAlign: 'center' }}>
            <div style={{ color: '#7a7663', fontSize: 16 }}>Loading…</div>
            <a href="/?reset=1" style={{ display: 'inline-block', marginTop: 18, fontSize: 13, color: '#0f6b4b' }}>Stuck? Tap to refresh / رک گیا؟ یہاں دبائیں</a>
          </div>
        </div>
      );
    }

    if (this.state.pinLocked) return this.renderPinLock();
    const { route } = this.state;
    const plans = this.activePlans();
    const titles = {
      dashboard: ['Dashboard', 'ڈیش بورڈ', 'Overview of your business'],
      customers:  ['Customers', 'گاہک',      'All buyers on installments'],
      customer:   ['Customer',  'گاہک',      'Profile & plans'],
      products:   ['Products',  'اشیاء',     'Catalog & stock'],
      plans:      ['Installment Plans', 'اقساط', 'Active and completed plans'],
      newplan:    ['New Plan',  'نیا پلان',  'Create an installment plan'],
      record:     ['Record Payment', 'رقم وصول', 'Fast collection'],
      reports:    ['Reports',   'رپورٹس',    'Cashflow & analytics'],
      insights:   ['Insights',  'جائزہ',     'Forecast, risk & profit'],
      reminders:  ['Reminders', 'یاد دہانی', 'Follow-ups & notifications'],
      ledger:     ['Ledger',     'لیجر',      'Income & expenses'],
      daybook:    ['Daily Book', 'روزنامچہ',  'Day-by-day cash register'],
      pnl:        ['Profit & Loss', 'نفع نقصان', 'Monthly P&L report'],
      accounts:   ['Accounts',  'اکاؤنٹس',  'Payment accounts & balances'],
      udharbook:  ['Udhar Book', 'اُدھار بک', 'Lent & borrowed tracking'],
      settings:   ['Settings',  'ترتیبات',   'Business preferences'],
      devices:    ['Device Lock', 'ڈیوائس لاک', 'Enrolled phones on installment'],
      audit:      ['Staff & Audit', 'عملہ اور ریکارڈ', 'Staff, salaries, logins & activity'],
      recovery:   ['Recovery', 'ریکوری', 'Field collection'],
      automation: ['WA Automation', 'واٹس ایپ آٹومیشن', 'Automatic WhatsApp messages'],
      stock:      ['IMEI Stock', 'IMEI اسٹاک', 'Phones in stock by IMEI'],
    };
    const t = titles[route === 'staff' ? 'audit' : route] || titles.dashboard;
    const overdueCount = plans.reduce((a, pl) => a + this.planStats(pl).overdue.length, 0);

    const isOnCustomer = route === 'customer' || route === 'customers';

    // Every module, grouped. The desktop sidebar and the phone "More" sheet both
    // draw from this list, so a module added here shows up in both.
    const navItems = [
      { group: 'Installments', key: 'dashboard', label: 'Dashboard' },
      { key: 'customers', label: 'Customers' },
      { key: 'plans', label: 'Plans' },
      { key: 'products', label: 'Products' },
      { key: 'insights', label: 'Insights' },
      { key: 'reports', label: 'Reports' },
      { key: 'reminders', label: 'Reminders', badge: overdueCount > 0 ? String(overdueCount) : null },
      { group: 'Money', key: 'ledger', label: 'Ledger' },
      { key: 'daybook', label: 'Daily Book' },
      { key: 'pnl', label: 'Profit & Loss' },
      { key: 'accounts', label: 'Accounts' },
      { key: 'udharbook', label: 'Udhar Book' },
      { group: 'Shop', key: 'devices', label: 'Device Lock' },
      { key: 'audit', label: 'Staff & Audit' },
      { key: 'recovery', label: 'Recovery' },
      { key: 'automation', label: 'WA Automation' },
      { key: 'stock', label: 'IMEI Stock' },
      { key: 'settings', label: 'Settings' },
    ].map(x => ({ ...x, icon: x.key, go: () => this.go(x.key) }))
      .reduce((acc, x) => { acc.sec = x.group || acc.sec; if (this.canRoute(x.key)) acc.list.push({ ...x, sec: acc.sec }); return acc; }, { sec: '', list: [] }).list
      .map((x, i, a) => ({ ...x, group: i === 0 || a[i - 1].sec !== x.sec ? x.sec : undefined, active: route === x.key || (x.key === 'customers' && isOnCustomer) || (x.key === 'audit' && route === 'staff') || (x.key === 'plans' && (route === 'newplan' || route === 'record')) }));
    const navGroups = navItems.reduce((acc, x) => { if (x.group) acc.push({ name: x.group, items: [] }); acc[acc.length - 1].items.push(x); return acc; }, []);

    const mobileNav = [
      { key: 'dashboard', label: 'Home' },
      { key: 'plans', label: 'Plans' },
      { key: 'newplan', label: 'New', primary: true },
      { key: 'customers', label: 'Customers' },
      { key: 'menu', label: 'More' },
    ].filter(x => x.key === 'menu' || this.canUse(moduleOfRoute(x.key)))
      .map(x => ({ ...x, go: x.key === 'menu' ? () => this.setState({ menuOpen: true }) : () => this.go(x.key), active: x.key === 'menu' ? !!this.state.menuOpen : (route === x.key || (x.key === 'customers' && isOnCustomer) || (x.key === 'plans' && route === 'record')) }));
    const initials = (this.state.settings.ownerName || 'O').split(' ').map(w => w[0]).slice(0, 2).join('').toUpperCase();
    const onSearch = e => {
      const q = e.target.value;
      const upd = { searchQuery: q };
      if (q && !['customers', 'products', 'plans'].includes(this.state.route)) upd.route = 'customers';
      this.setState(upd);
    };

    if (route === 'udharbook' && this.canUse('udharbook')) {
      const udharTab = this.state.udharTab || 'parties';
      const ubParties = this._getUdharParties();
      const ubReceivable = ubParties.reduce((s, p) => s + Math.max(0, p.balance), 0);
      const ubPayable = ubParties.reduce((s, p) => s + Math.max(0, -p.balance), 0);
      const ubNet = ubReceivable - ubPayable;
      return (
        <div style={{ minHeight: '100vh', background: '#f4f6f3', display: 'flex', flexDirection: 'column', paddingTop: this._isDemo ? 28 : 0 }}>
          <Head>
            <title>Udhar Book — Hisaab Kitaab</title>
            <meta name="description" content="Digital udhar tracking — lent & borrowed" />
            <meta name="theme-color" content="#0f6b4f" />
          </Head>

          {this._isDemo && <div style={{ position: 'fixed', top: 0, left: 0, right: 0, zIndex: 9999, background: '#0f6b4f', color: '#fff', textAlign: 'center', padding: '6px 12px', fontSize: 12, fontWeight: 700, letterSpacing: '.5px' }}>
            DEMO MODE — Sample data · <a href="https://wa.me/923001234567?text=I%20want%20Udhar%20Book" style={{ color: '#fef3c7', textDecoration: 'underline' }}>Get Started →</a>
          </div>}

          {/* Green Header */}
          <div style={{ background: '#0f6b4f', color: '#fff', position: 'sticky', top: this._isDemo ? 28 : 0, zIndex: 40 }}>
            <div style={{ maxWidth: 900, margin: '0 auto', padding: '10px 14px 12px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
                <div style={{ width: 32, height: 32, borderRadius: 9, overflow: 'hidden', background: 'rgba(255,255,255,.16)', flexShrink: 0 }}>
                  <img src="/logo-mark-white.svg" alt="" style={{ width: '100%', height: '100%', objectFit: 'contain', padding: 3, boxSizing: 'border-box' }} />
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 14, fontWeight: 700, letterSpacing: '-0.2px' }}>{this.state.settings.businessName || 'Udhar Book'}</div>
                  <div style={{ fontSize: 10.5, opacity: .72, fontWeight: 500 }}>Hisaab Kitaab</div>
                </div>
                <button onClick={() => { if (this.state.waStatus === 'ready') this.setState({ waModal: true }); else this.connectWhatsApp(); }} style={{ display: 'flex', alignItems: 'center', gap: 5, padding: '6px 12px', borderRadius: 16, background: 'rgba(255,255,255,.16)', border: 'none', cursor: 'pointer', color: '#fff', fontSize: 12, fontWeight: 600 }}>
                  <div style={{ width: 7, height: 7, borderRadius: '50%', background: this.state.waStatus === 'ready' ? '#4ade80' : '#fbbf24' }} />
                  WA
                </button>
                <button onClick={() => this.go('dashboard')} style={{ padding: '6px 12px', borderRadius: 16, background: 'rgba(255,255,255,.16)', border: 'none', cursor: 'pointer', color: '#fff', fontSize: 12, fontWeight: 600 }}>← Aqsat</button>
              </div>
              <div style={{ display: 'flex', marginTop: 10, background: 'rgba(255,255,255,.12)', borderRadius: 11, overflow: 'hidden' }}>
                <div style={{ flex: 1, padding: '8px 12px' }}>
                  <div style={{ fontSize: 9.5, fontWeight: 600, opacity: .72, letterSpacing: '.3px' }}>YOU WILL GET</div>
                  <div className="round" style={{ fontSize: 17, fontWeight: 800, marginTop: 2, fontVariantNumeric: 'tabular-nums' }}>{this.fmtPKR(ubReceivable)}</div>
                </div>
                <div style={{ width: 1, background: 'rgba(255,255,255,.18)' }} />
                <div style={{ flex: 1, padding: '8px 12px' }}>
                  <div style={{ fontSize: 9.5, fontWeight: 600, opacity: .72, letterSpacing: '.3px' }}>YOU WILL GIVE</div>
                  <div className="round" style={{ fontSize: 17, fontWeight: 800, marginTop: 2, fontVariantNumeric: 'tabular-nums' }}>{this.fmtPKR(ubPayable)}</div>
                </div>
              </div>
              <div style={{ marginTop: 6, background: 'rgba(255,255,255,.18)', borderRadius: 10, padding: '7px 12px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div style={{ fontSize: 10, fontWeight: 600, opacity: .82 }}>NET BALANCE / بقایا</div>
                <div className="round" style={{ fontSize: 16, fontWeight: 800, fontVariantNumeric: 'tabular-nums', color: ubNet >= 0 ? '#4ade80' : '#fca5a5' }}>{ubNet >= 0 ? '+' : '-'} {this.fmtPKR(Math.abs(ubNet))}</div>
              </div>
            </div>
          </div>

          {/* Tab Chips */}
          <div style={{ display: 'flex', gap: 6, padding: '8px 14px 7px', background: '#fff', borderBottom: '1px solid #e6eae5', overflowX: 'auto', WebkitOverflowScrolling: 'touch' }}>
            <div style={{ maxWidth: 900, margin: '0 auto', width: '100%', display: 'flex', gap: 6 }}>
              {[
                { key: 'parties',  label: 'Khata' },
                { key: 'last24h',  label: '24 Hours' },
                { key: 'activity', label: 'Activity' },
                { key: 'reports',  label: 'Reports' },
              ].map(t => (
                <button key={t.key} onClick={() => this.setState({ udharTab: t.key, udharPerson: null, invoiceView: null })} style={{ padding: '5px 11px', borderRadius: 14, fontSize: 11, fontWeight: 600, whiteSpace: 'nowrap', cursor: 'pointer', background: udharTab === t.key ? '#0f6b4f' : '#fff', color: udharTab === t.key ? '#fff' : '#3d4a44', border: udharTab === t.key ? 'none' : '1px solid #d8ded9', transition: 'all .15s' }}>{t.label}</button>
              ))}
            </div>
          </div>

          {/* Main Content */}
          <div className="udhar-body" style={{ flex: 1, maxWidth: 900, margin: '0 auto', width: '100%', background: '#fff', paddingBottom: 110 }}>
            {this.renderUdharBook()}
          </div>

          {/* Floating Action Buttons */}
          <div style={{ position: 'fixed', bottom: 52, left: 0, right: 0, zIndex: 25, background: 'linear-gradient(180deg, rgba(255,255,255,0), #fff 40%)' }}>
            <div style={{ maxWidth: 900, margin: '0 auto', display: 'flex', gap: 8, padding: '8px 14px' }}>
              <button onClick={() => { this.openUdpiModal(); setTimeout(() => this.setState({ udpiModal: { ...this.state.udpiModal, direction: 'lent' } }), 50); }} style={{ flex: 1, height: 40, borderRadius: 11, background: '#c0392b', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 13, fontWeight: 700, border: 'none', cursor: 'pointer' }}>＋ Udhaar</button>
              <button onClick={() => { this.openUdpiModal(); setTimeout(() => this.setState({ udpiModal: { ...this.state.udpiModal, direction: 'borrowed' } }), 50); }} style={{ flex: 1, height: 40, borderRadius: 11, background: '#0f6b4f', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 13, fontWeight: 700, border: 'none', cursor: 'pointer' }}>＋ Payment</button>
            </div>
          </div>

          {/* Bottom Tab Bar */}
          <nav style={{ position: 'fixed', bottom: 0, left: 0, right: 0, height: 52, background: '#fff', borderTop: '1px solid #e6eae5', display: 'flex', alignItems: 'stretch', paddingBottom: 4, zIndex: 30 }}>
            <div style={{ maxWidth: 900, margin: '0 auto', width: '100%', display: 'flex', alignItems: 'stretch' }}>
              {[
                { key: 'parties',  icon: '📒', label: 'Khata' },
                { key: 'last24h',  icon: '⏱️', label: '24 Hours' },
                { key: 'activity', icon: '📋', label: 'Activity' },
                { key: 'reports',  icon: '📊', label: 'Reports' },
                { key: 'more',     icon: '⋯',  label: 'More' },
              ].map(item => (
                <button key={item.key} onClick={() => item.key === 'more' ? this.go(this.firstModule() || 'dashboard') : this.setState({ udharTab: item.key, udharPerson: null, invoiceView: null })} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 2, border: 'none', cursor: 'pointer', background: 'transparent', color: udharTab === item.key ? '#0f6b4f' : '#9aa69f', transition: 'all .15s' }}>
                  <span style={{ fontSize: 14, lineHeight: 1 }}>{item.icon}</span>
                  <span style={{ fontSize: 9.5, fontWeight: 700, letterSpacing: '.1px' }}>{item.label}</span>
                </button>
              ))}
            </div>
          </nav>

          {/* WA Modal */}
          {this.state.waModal ? this.h('div', { onClick: (e) => { if (e.target === e.currentTarget) { this.setState({ waModal: false }); this.stopWAPolling(); } }, style: { position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(20,32,27,.42)', zIndex: 9999, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20 } },
            this.h('div', { style: { background: '#fff', borderRadius: 22, padding: 20, maxWidth: 360, width: '100%', textAlign: 'center', border: '1px solid #e6eae5' } },
              this.h('div', { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 } },
                this.h('div', { style: { fontSize: 16, fontWeight: 700, color: '#16211c' } }, 'WhatsApp Connection'),
                this.h('button', { onClick: () => { this.setState({ waModal: false }); this.stopWAPolling(); }, style: { background: 'none', border: 'none', color: '#8b978f', fontSize: 18, cursor: 'pointer', padding: 4 } }, '✕'),
              ),
              this.h('div', { style: { display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, marginBottom: 16 } },
                this.h('div', { style: { width: 10, height: 10, borderRadius: '50%', background: this.state.waStatus === 'ready' ? '#0f6b4f' : this.state.waStatus === 'qr' ? '#f59e0b' : '#c0392b' } }),
                this.h('div', { style: { fontSize: 13, fontWeight: 700, color: this.state.waStatus === 'ready' ? '#0f6b4f' : '#16211c' } },
                  this.state.waStatus === 'ready' ? 'Connected' : this.state.waStatus === 'qr' ? 'Scan QR Code' : this.state.waStatus === 'authenticated' ? 'Loading...' : 'Disconnected'),
              ),
              this.state.waStatus === 'qr' && this.state.waQR ? this.h('div', { style: { marginBottom: 16 } },
                this.h('img', { src: this.state.waQR, alt: 'QR Code', style: { width: 220, height: 220, borderRadius: 12, background: 'white', padding: 8 } }),
                this.h('div', { style: { fontSize: 11, color: '#8b978f', marginTop: 8 } }, 'WhatsApp → Linked Devices → Link'),
              ) : null,
              this.state.waStatus === 'disconnected' ? this.h('button', { onClick: () => this.connectWhatsApp(), style: { width: '100%', padding: '12px', borderRadius: 14, background: '#25D366', color: 'white', fontWeight: 700, fontSize: 14, border: 'none', marginTop: 8, cursor: 'pointer' } }, 'Connect WhatsApp') : null,
              this.state.waStatus === 'ready' ? this.h('div', { style: { marginTop: 12, borderTop: '1px solid #e6eae5', paddingTop: 12, textAlign: 'left' } },
                this.h('div', { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 } },
                  this.h('div', {},
                    this.h('div', { style: { fontSize: 13, fontWeight: 700, color: '#16211c' } }, 'Auto-Reply Bot'),
                    this.h('div', { style: { fontSize: 11, color: '#8b978f' } }, 'خودکار جواب'),
                  ),
                  this.h('button', { onClick: () => this.toggleWABot(), style: { padding: '6px 14px', borderRadius: 8, fontWeight: 700, fontSize: 12, border: 'none', cursor: 'pointer', background: this.state.waBotEnabled ? '#0f6b4f' : '#f4f6f3', color: this.state.waBotEnabled ? '#fff' : '#8b978f' } }, this.state.waBotEnabled ? 'ON' : 'OFF'),
                ),
                this.h('button', { onClick: () => this.sendWAReminders(), disabled: this.state.waReminding, style: { width: '100%', padding: '10px', borderRadius: 10, background: '#eaf5ee', color: '#0f6b4f', fontWeight: 700, fontSize: 13, border: '1px solid #d3e9dd', cursor: 'pointer', marginBottom: 8 } }, this.state.waReminding ? 'Sending...' : '📢 Send Reminders / یاد دہانی'),
                this.h('button', { onClick: () => this.fetchBotLog(), style: { width: '100%', padding: '8px', borderRadius: 10, background: '#f4f6f3', color: '#3d4a44', fontWeight: 600, fontSize: 12, border: '1px solid #e6eae5', cursor: 'pointer', marginBottom: 8 } }, '📋 View Bot Log'),
                this.state.waBotLog.length > 0 ? this.h('div', { style: { maxHeight: 150, overflowY: 'auto', fontSize: 11, color: '#3d4a44', background: '#f8faf7', borderRadius: 8, padding: 8, border: '1px solid #e6eae5' } },
                  this.state.waBotLog.map(function(log, i) { return React.createElement('div', { key: i, style: { padding: '3px 0', borderBottom: i < 10 ? '1px solid #eef1ec' : 'none' } }, log.time + ' · ' + log.from + ' → ' + log.action); }),
                ) : null,
                this.h('div', { style: { marginTop: 10 } },
                  this.h('button', { onClick: () => this.disconnectWhatsApp(), style: { width: '100%', padding: '10px', borderRadius: 12, background: '#fff', color: '#c0392b', fontWeight: 700, fontSize: 12, border: '1.5px solid #c0392b', cursor: 'pointer' } }, 'Disconnect'),
                ),
              ) : null,
            ),
          ) : null}

          {this.renderUdpiModal()}
          {this.renderInvoiceModal()}
          {this.state.pinModal.open && this.renderPinModal()}
          {this.state.dailyReport && this.renderDailyReport()}
          {this.state.pdfSheet && this.renderPdfSheet()}
          {this.state.pdfSheet && this.state.slipSign && this.renderSlipSign()}
          {this.state.udharStatementModal && this.renderUdharStatementModal()}
          {this.state.staffConfirm && this.renderStaffConfirm()}
        </div>
      );
    }

    return (
      <div className={this.state.darkMode ? 'app dark' : 'app'} style={{ minHeight: '100vh', display: 'flex', background: '#ffffff', paddingTop: this._isDemo ? 28 : 0 }}>
        <Head>
          <title>Aqsat — Installment Manager</title>
          <meta name="description" content="Installment management for electronics & appliance shops" />
        </Head>

        {this._isDemo && <div style={{ position: 'fixed', top: 0, left: 0, right: 0, zIndex: 9999, background: '#0f6b4f', color: '#fff', textAlign: 'center', padding: '6px 12px', fontSize: 12, fontWeight: 700, letterSpacing: '.5px' }}>
          DEMO MODE — Sample data shown · <a href="https://wa.me/923001234567?text=I%20want%20Aqsat%20Manager" style={{ color: '#fef3c7', textDecoration: 'underline' }}>Get Started →</a>
        </div>}

        {/* Sidebar desktop */}
        <aside className="desktop-only app-sidebar" style={{ width: 248, flexShrink: 0, background: '#10261b', color: '#c4d6cb', padding: '18px 12px 12px', display: 'flex', flexDirection: 'column', position: 'sticky', top: this._isDemo ? 28 : 0, height: this._isDemo ? 'calc(100vh - 28px)' : '100vh', overflowY: 'auto' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 11, padding: '2px 8px 10px' }}>
            <div style={{ width: 38, height: 38, borderRadius: 11, background: '#1f8a5f', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}><img src="/logo-mark-white.svg" alt="Aqsat" style={{ width: '100%', height: '100%', padding: 6, boxSizing: 'border-box' }} /></div>
            <div style={{ minWidth: 0 }}>
              <div style={{ fontWeight: 800, fontSize: 16, color: '#ffffff', letterSpacing: '-0.01em' }}>Aqsat</div>
              <div style={{ fontSize: 11.5, color: '#9fb8a9', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{this.state.settings.businessName || 'Installment Manager'}</div>
            </div>
          </div>
          {navItems.map(item => (
            <React.Fragment key={item.key}>
              {item.group && <div className="nav-group">{item.group}</div>}
              <button className={'nav-dark' + (item.active ? ' on' : '')} onClick={item.go} aria-current={item.active ? 'page' : undefined}>
                <Icon name={item.icon} size={18} />
                <span style={{ flex: 1 }}>{item.label}</span>
                {item.badge && <span style={{ background: '#e0a526', color: '#10261b', fontSize: 11, fontWeight: 800, padding: '1px 8px', borderRadius: 10 }}>{item.badge}</span>}
              </button>
            </React.Fragment>
          ))}
          <div style={{ marginTop: 'auto', paddingTop: 14 }}>
            <div style={{ padding: '10px', borderRadius: 12, background: '#173224', display: 'flex', alignItems: 'center', gap: 10 }}>
              <div style={{ width: 34, height: 34, borderRadius: '50%', background: '#e8dfc4', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, fontSize: 12, color: '#10261b', flexShrink: 0 }}>{initials}</div>
              <div style={{ minWidth: 0 }}>
                <div style={{ fontWeight: 700, fontSize: 13, color: '#ffffff', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{this.state.settings.ownerName || 'Owner'}</div>
                <div style={{ fontSize: 11.5, color: '#9fb8a9', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{this.state.settings.businessName || 'Aqsat'}</div>
              </div>
            </div>
          </div>
        </aside>

        {/* Mobile topbar */}
        <div className="mobile-only" style={{ position: 'fixed', top: this._isDemo ? 28 : 0, left: 0, right: 0, zIndex: 30, background: '#ffffff', borderBottom: '1px solid #ece8dc', padding: '10px 14px', display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{ width: 34, height: 34, borderRadius: 10, background: '#0f6b4b', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}><img src="/logo-mark-white.svg" alt="Aqsat" style={{ width: '100%', height: '100%', padding: 5, boxSizing: 'border-box' }} /></div>
          <div style={{ fontSize: 15, fontWeight: 800, letterSpacing: '-0.01em', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', flexShrink: 1, maxWidth: '34%' }}>{t[0]}</div>
          <label style={{ flex: 1, minWidth: 0, height: 40, background: '#f4f1e6', borderRadius: 11, padding: '0 10px', display: 'flex', alignItems: 'center', gap: 6, color: '#7a7663' }}>
            <Icon name="search" size={16} />
            <input aria-label="Search" placeholder="Search…" value={this.state.searchQuery} onChange={onSearch} style={{ border: 'none', outline: 'none', background: 'transparent', fontSize: 14, flex: 1, minWidth: 0, color: '#1a2b1f' }} />
          </label>
          {this.canUse('reminders') && <button aria-label="Reminders" onClick={() => this.go('reminders')} style={{ width: 40, height: 40, borderRadius: 11, background: '#f4f1e6', color: '#3a4a3f', display: 'flex', alignItems: 'center', justifyContent: 'center', position: 'relative', flexShrink: 0 }}>
            <Icon name="reminders" size={18} />
            {overdueCount > 0 && <span style={{ position: 'absolute', top: 8, right: 9, width: 8, height: 8, background: '#d93b3b', borderRadius: '50%' }} />}
          </button>}
        </div>

        {/* Main */}
        <main className="app-main" style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column' }}>
          {/* Desktop topbar */}
          <div className="desktop-only" style={{ padding: '14px 32px', display: 'flex', alignItems: 'center', gap: 14, borderBottom: '1px solid #ece8dc', background: '#ffffff', position: 'sticky', top: this._isDemo ? 28 : 0, zIndex: 20 }}>
            <div style={{ minWidth: 0 }}>
              <div style={{ fontSize: 20, fontWeight: 800, letterSpacing: '-0.02em', display: 'flex', alignItems: 'baseline', gap: 8 }}>
                {t[0]} <span className="ur" style={{ fontSize: 13, color: '#7a7663', fontWeight: 400 }}>{t[1]}</span>
              </div>
              <div style={{ fontSize: 12, color: '#7a7663', marginTop: 1 }}>{t[2]}</div>
            </div>
            <div style={{ flex: 1, display: 'flex', justifyContent: 'center' }}>
              <label style={{ width: 'min(440px,100%)', height: 42, background: '#ffffff', border: '1px solid #ece8dc', borderRadius: 12, padding: '0 12px', display: 'flex', alignItems: 'center', gap: 8, color: '#7a7663' }}>
                <Icon name="search" size={16} />
                <input id="global-search-input" aria-label="Search" placeholder="Search customer, phone, voucher, IMEI…" value={this.state.searchQuery} onChange={onSearch} style={{ border: 'none', outline: 'none', flex: 1, fontSize: 14, background: 'transparent', color: '#1a2b1f' }} />
                <span style={{ fontSize: 11, color: '#7a7663', background: '#f4f1e6', padding: '2px 6px', borderRadius: 5 }}>⌘K</span>
              </label>
            </div>
            {this.canUse('plans') && <button className="btn" onClick={() => this.go('newplan')} style={{ background: '#0f6b4b', color: 'white', height: 42, padding: '0 16px', borderRadius: 11, fontWeight: 700, fontSize: 13.5, display: 'flex', alignItems: 'center', gap: 7 }}><Icon name="plus" size={16} stroke={2.5} />New Plan</button>}
            {this.canUse('reminders') && <button className="btn" aria-label="Reminders" title="Reminders" onClick={() => this.go('reminders')} style={{ width: 42, height: 42, borderRadius: 11, background: '#f4f1e6', color: '#3a4a3f', display: 'flex', alignItems: 'center', justifyContent: 'center', position: 'relative' }}>
              <Icon name="reminders" size={18} />
              {overdueCount > 0 && <span style={{ position: 'absolute', top: 9, right: 10, width: 8, height: 8, background: '#d93b3b', borderRadius: '50%' }} />}
            </button>}
          </div>

          {/* Screen area — extra top padding on mobile for fixed header */}
          <div style={{ padding: '22px 28px', flex: 1, width: '100%', maxWidth: 1320 }} className="screen-container">
            <div className="mobile-only" style={{ height: 56 }} />
            {!this.canRoute(route) ? null : <>
            {route === 'dashboard'  && this.renderDashboard()}
            {route === 'customers'  && this.renderCustomers()}
            {route === 'customer'   && this.renderCustomerDetail()}
            {route === 'products'   && this.renderProducts()}
            {route === 'plans'      && this.renderPlans()}
            {route === 'newplan'    && this.renderNewPlan()}
            {route === 'record'     && this.renderRecordPayment()}
            {route === 'reports'    && this.renderReports()}
            {route === 'insights'   && this.renderInsights()}
            {route === 'reminders'  && this.renderReminders()}
            {route === 'ledger'     && this.renderLedger()}
            {route === 'daybook'    && this.renderDayBook()}
            {route === 'pnl'        && this.renderPnL()}
            {route === 'accounts'   && this.renderAccounts()}

            {route === 'settings'   && this.renderSettings()}
            {route === 'devices'    && <DevicesPanel embedded confirm={this.confirmStaffPin} />}
            {(route === 'audit' || route === 'staff') && this.renderStaffAudit()}
            {route === 'recovery'   && <RecoveryPanel api={this.staffApi} />}
            {route === 'automation' && <AutomationPanel api={this.staffApi} />}
            {route === 'stock'      && <StockPanel api={this.staffApi} />}
            </>}
          </div>
        </main>

        {/* Mobile bottom nav */}
        <nav className="mobile-only bottom-nav" aria-label="Main" style={{ position: 'fixed', bottom: 0, left: 0, right: 0, background: '#ffffff', borderTop: '1px solid #ece8dc', padding: '6px 6px calc(6px + env(safe-area-inset-bottom))', display: 'flex', alignItems: 'flex-end', zIndex: 30 }}>
          {mobileNav.map(item => item.primary ? (
            <div key={item.key} style={{ flex: 1, display: 'flex', justifyContent: 'center' }}>
              <button onClick={item.go} aria-label="New plan" style={{ width: 56, height: 56, marginTop: -26, borderRadius: 18, background: '#0f6b4b', color: '#ffffff', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 8px 20px rgba(15,107,75,0.35)', border: '4px solid #ffffff' }}><Icon name="plus" size={24} stroke={2.5} /></button>
            </div>
          ) : (
            <button key={item.key} onClick={item.go} aria-current={item.active ? 'page' : undefined} style={{ flex: 1, minHeight: 50, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 3, borderRadius: 12, color: item.active ? '#0f6b4b' : '#7a7663', position: 'relative' }}>
              <Icon name={item.key === 'menu' ? 'menu' : item.key} size={21} stroke={item.active ? 2.3 : 2} />
              <span style={{ fontSize: 11, fontWeight: item.active ? 800 : 600 }}>{item.label}</span>
              {item.key === 'menu' && overdueCount > 0 && <span style={{ position: 'absolute', top: 4, right: '28%', width: 8, height: 8, background: '#d93b3b', borderRadius: '50%' }} />}
            </button>
          ))}
        </nav>

        {/* Modals */}
        {this.state.addProductOpen        && this.renderAddProductModal()}
        {this.state.editProductModal.open && this.renderEditProductModal()}
        {this.state.addCustomerOpen       && this.renderAddCustomer()}
        {this.state.editCustomerModal.open && this.renderEditCustomerModal()}
        {this.state.paymentModalOpen      && this.renderPaymentModal()}
        {this.state.receiptOpen           && this.renderReceipt()}
        {this.state.dailyReport           && this.renderDailyReport()}
        {this.state.pdfSheet              && this.renderPdfSheet()}
        {this.state.pdfSheet && this.state.slipSign && this.renderSlipSign()}
        {this.state.deletePlanModal.open  && this.renderDeleteModal()}
        {this.state.editPlanModal.open    && this.renderEditModal()}
        {this.state.pinModal.open         && this.renderPinModal()}
        {this.state.staffConfirm && this.renderStaffConfirm()}
        {this.state.udharStatementModal && this.renderUdharStatementModal()}

        {/* Mobile "More" sheet: every module, grouped like the sidebar */}
        {this.state.menuOpen && (
          <div onClick={() => this.setState({ menuOpen: false })} className="mobile-only" style={{ position: 'fixed', inset: 0, background: 'rgba(16,38,27,0.55)', zIndex: 50, display: 'flex', alignItems: 'flex-end' }}>
            <div onClick={e => e.stopPropagation()} role="dialog" aria-label="All modules" style={{ background: '#ffffff', borderRadius: '22px 22px 0 0', padding: '10px 16px calc(18px + env(safe-area-inset-bottom))', width: '100%', maxHeight: '88vh', display: 'flex', flexDirection: 'column', animation: 'slideIn .2s ease' }}>
              <div style={{ width: 40, height: 4, borderRadius: 2, background: '#d9d5c7', margin: '0 auto 10px' }} />
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, paddingBottom: 10 }}>
                <div style={{ width: 38, height: 38, borderRadius: '50%', background: '#e8dfc4', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, fontSize: 13, color: '#10261b', flexShrink: 0 }}>{initials}</div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontWeight: 800, fontSize: 15 }}>{this.state.settings.ownerName || 'Owner'}</div>
                  <div style={{ fontSize: 12, color: '#7a7663' }}>{this.state.settings.businessName || 'Aqsat'}</div>
                </div>
                <button aria-label="Close" onClick={() => this.setState({ menuOpen: false })} style={{ width: 40, height: 40, borderRadius: 12, background: '#f4f1e6', color: '#3a4a3f', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Icon name="x" size={18} /></button>
              </div>
              <div style={{ overflowY: 'auto', flex: 1, paddingBottom: 6 }}>
                {navGroups.map(g => (
                  <div key={g.name} style={{ marginTop: 8 }}>
                    <div style={{ fontSize: 11, fontWeight: 800, letterSpacing: '0.08em', textTransform: 'uppercase', color: '#7a7663', padding: '6px 2px 8px' }}>{g.name}</div>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,minmax(0,1fr))', gap: 8 }}>
                      {g.items.map(item => (
                        <button key={item.key} onClick={() => { item.go(); this.setState({ menuOpen: false }); }} style={{ minHeight: 78, padding: '10px 6px', borderRadius: 14, background: item.active ? '#eaf5ee' : '#fdfcf8', border: '1px solid ' + (item.active ? '#0f6b4b' : '#ece8dc'), color: item.active ? '#0f6b4b' : '#1a2b1f', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 7, position: 'relative', fontSize: 12.5, fontWeight: 700, textAlign: 'center', lineHeight: 1.2 }}>
                          <span style={{ width: 34, height: 34, borderRadius: 10, background: item.active ? '#0f6b4b' : '#f4f1e6', color: item.active ? '#ffffff' : '#0f6b4b', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Icon name={item.icon} size={18} /></span>
                          {item.label}
                          {item.badge && <span style={{ position: 'absolute', top: 6, right: 6, background: '#fce8b7', color: '#7a5100', fontSize: 10, fontWeight: 800, padding: '1px 6px', borderRadius: 10 }}>{item.badge}</span>}
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
              <button onClick={() => { this.openAddProduct(); this.setState({ menuOpen: false }); }} style={{ marginTop: 10, width: '100%', height: 50, borderRadius: 14, background: '#0f6b4b', color: 'white', fontWeight: 700, fontSize: 15, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, flexShrink: 0 }}>
                <Icon name="plus" size={18} stroke={2.5} />Add Product
              </button>
            </div>
          </div>
        )}
      </div>
    );
  }
}
