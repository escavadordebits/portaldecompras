/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  LayoutDashboard,
  ShoppingCart,
  Search,
  Plus,
  LogOut,
  User,
  Package,
  Truck,
  CheckCircle,
  CheckCircle2,
  Clock,
  AlertCircle,
  Menu,
  X,
  Loader2,
  ChevronRight,
  ChevronLeft,
  ChevronsLeft,
  ChevronsRight,
  RotateCw,
  FileText,
  Settings,
  Paperclip,
  ClipboardList,
  TrendingUp,
  CreditCard,
  ArrowUpRight,
  CheckSquare,
  ShieldCheck,
  Zap,
  Globe,
  Edit,
  Trash2,
  Building,
  Users,
  DollarSign,
  Activity,
  Briefcase,
  Calculator,
  FileSpreadsheet,
  Ruler,
  Layers,
  Printer,
  ChevronDown,
  ChevronUp,
  Building2,
  GitBranch,
  Copy
} from 'lucide-react';
import { BidComparativeView } from './components/BidComparativeView';
import { RelationshipMapModal } from './components/RelationshipMapModal';
import { SessionConfigModal } from './components/SessionConfigModal';
import { MeasurementsSummaryModal } from './components/MeasurementsSummaryModal';
import { DocumentAttachmentsSection } from './components/DocumentAttachmentsSection';
import { SalesOrderPrintModal } from './components/SalesOrderPrintModal';
import { PurchaseOrderPrintModal } from './components/PurchaseOrderPrintModal';
import { DocumentListFilterBar, DocumentFilters } from './components/DocumentListFilterBar';
import { ConfirmCloseModal } from './components/ConfirmCloseModal';
import { DraftInvoicePromptModal } from './components/DraftInvoicePromptModal';
import { CustomerSelectionModal } from './components/CustomerSelectionModal';
import { motion, AnimatePresence } from 'motion/react';
import { useAuthState } from 'react-firebase-hooks/auth';
import { auth, db, signInWithGoogle } from './lib/firebase';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  query,
  where,
  deleteDoc,
  updateDoc,
  setDoc,
  onSnapshot,
  serverTimestamp
} from 'firebase/firestore';
import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  sendPasswordResetEmail,
  signOut
} from 'firebase/auth';
import { sapService, normalizeSapCompany, resolveSapFinancialProject, getDocumentWO, calculateUDataPgtoFromPymntGroup, sanitizeDisplayRequester, isSapServiceUser } from './services/sapService';
import { matchPartnerQuery } from './utils/taxUtils';
import { calculatePersonnelCost, calculateNormalDiarias, calculateDaysBetween, calculateRentalCost, parseDecimalInput } from './utils/costCalculations';
import { DecimalInput } from './components/DecimalInput';
import { SAP_CONFIG } from './config/sapConfig';
import UserManagementView from './components/UserManagementView';
import { ApprovalsCenterView } from './components/ApprovalsCenterView';
import { APP_VERSION_TAG } from './config/version';
import { Button } from '@/components/ui/button';

// Enhanced Logo Component using Icons
const Logo = ({ size = "md", className = "" }: { size?: "sm" | "md" | "lg" | "xl", className?: string }) => {
  const iconSize = {
    sm: "w-5 h-5",
    md: "w-6 h-6",
    lg: "w-8 h-8",
    xl: "w-10 h-10"
  }[size];

  const containerSize = {
    sm: "p-1",
    md: "p-1.5",
    lg: "p-2",
    xl: "p-3"
  }[size];

  return (
    <div className={`inline-flex items-center justify-center bg-evo-teal text-white rounded-md shadow-sm ${containerSize} ${className}`}>
      <ShieldCheck className={iconSize} />
    </div>
  );
};
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogTrigger,
  DialogFooter,
  DialogClose
} from '@/components/ui/dialog';
import { Toaster } from '@/components/ui/sonner';
import { toast } from 'sonner';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell
} from 'recharts';

type View = 'dashboard' | 'create-order' | 'list-orders' | 'create-request' | 'list-requests' | 'create-quotation' | 'list-quotations' | 'bid-map' | 'approvals' | 'create-down-payment' | 'list-down-payments' | 'quality' | 'maintenance' | 'costs' | 'calibration' | 'quotation-portal' | 'users' | 'sales-orders';

function SupplierPortalView({ docEntry }: { docEntry: number }) {
  const [quotation, setQuotation] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [paymentTerms, setPaymentTerms] = useState('');
  const [notes, setNotes] = useState('');
  const [lines, setLines] = useState<any[]>([]);

  useEffect(() => {
    fetchQuotation();
  }, [docEntry]);

  const fetchQuotation = async () => {
    try {
      const data = await sapService.getPurchaseQuotation(docEntry);
      setQuotation(data);
      setLines(data.DocumentLines.map((l: any) => ({
        LineNum: l.LineNum,
        ItemCode: l.ItemCode,
        ItemDescription: l.ItemDescription,
        Quantity: l.Quantity,
        UnitPrice: l.UnitPrice || 0,
        RequiredDate: l.RequiredDate ? l.RequiredDate.split('T')[0] : '',
      })));
    } catch (error) {
      toast.error('Erro ao carregar oferta.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmit = async () => {
    setIsSubmitting(true);
    try {
      const updateData = {
        Comments: `${notes}\nTerms: ${paymentTerms}`,
        DocumentLines: lines.map(l => ({
          LineNum: l.LineNum,
          UnitPrice: l.UnitPrice,
          RequiredDate: l.RequiredDate
        }))
      };
      await sapService.updatePurchaseQuotation(docEntry, updateData);
      toast.success('Oferta de compra atualizada com sucesso!');
      setQuotation(null); // Clear to show success state
    } catch (error) {
      toast.error('Erro ao enviar proposta comercial.');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isLoading) return <div className="flex items-center justify-center h-screen bg-evo-bg"><Loader2 className="animate-spin text-evo-teal w-12 h-12" /></div>;

  if (!quotation) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-evo-bg p-6">
        <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="max-w-md w-full text-center space-y-6">
          <div className="bg-white p-2 rounded shadow-xl inline-block mb-4">
            <Logo size="lg" />
          </div>
          <h2 className="text-3xl font-black text-evo-dark uppercase tracking-tight">Proposta Recebida</h2>
          <p className="text-gray-500 font-medium">Sua proposta comercial foi registrada com segurança no nosso sistema. Entraremos em contato em breve.</p>
          <Button onClick={() => window.close()} className="evo-button-primary w-full">Fechar Portal</Button>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-evo-bg font-sans">
      <header className="bg-evo-dark text-white p-6 shadow-2xl sticky top-0 z-50">
        <div className="max-w-7xl mx-auto flex justify-between items-center">
          <div className="flex items-center gap-4">
            <Logo size="md" className="bg-white text-evo-teal" />
            <div>
              <h1 className="text-2xl font-black tracking-tighter text-evo-teal">PORTAL DO FORNECEDOR</h1>
              <p className="text-[10px] uppercase font-bold tracking-[0.3em] opacity-40">Proposta Comercial para Oferta #{docEntry}</p>
            </div>
          </div>
          <div className="text-right">
            <p className="text-[10px] font-black uppercase text-white/40 tracking-widest">Empresa Requisitante</p>
            <p className="text-sm font-bold text-white">QUALITECH INSPEÇÕES</p>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto p-10 space-y-10 pb-32">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          <Card className="evo-card border-none col-span-2">
            <CardHeader className="bg-evo-bg/50 border-b border-evo-bg p-8">
              <CardTitle className="text-sm font-black uppercase tracking-widest text-evo-dark flex items-center gap-3">
                <ShoppingCart className="w-5 h-5 text-evo-teal" /> Itens Requisitados
              </CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <Table>
                <TableHeader className="bg-evo-bg/20">
                  <TableRow className="border-evo-bg hover:bg-transparent">
                    <TableHead className="text-[10px] font-black uppercase tracking-tight px-8 py-4">Produto / Descrição</TableHead>
                    <TableHead className="text-[10px] font-black uppercase tracking-tight text-center">Qtd</TableHead>
                    <TableHead className="text-[10px] font-black uppercase tracking-tight w-40">Preço Unitário (R$)</TableHead>
                    <TableHead className="text-[10px] font-black uppercase tracking-tight w-48">Previsão Entrega</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {lines.map((line, idx) => (
                    <TableRow key={idx} className="border-evo-bg transition-opacity">
                      <TableCell className="px-8 py-6">
                        <p className="text-[11px] font-black uppercase text-evo-dark">{line.ItemDescription}</p>
                        <p className="text-[9px] font-bold text-evo-teal uppercase tracking-widest">{line.ItemCode}</p>
                      </TableCell>
                      <TableCell className="text-center font-black text-xs text-evo-dark">{line.Quantity}</TableCell>
                      <TableCell>
                        <Input
                          type="number"
                          value={line.UnitPrice}
                          onChange={e => {
                            const newLines = [...lines];
                            newLines[idx].UnitPrice = parseFloat(e.target.value);
                            setLines(newLines);
                          }}
                          className="rounded-none h-10 border-evo-bg bg-white focus:ring-1 focus:ring-evo-teal font-bold text-xs"
                        />
                      </TableCell>
                      <TableCell>
                        <Input
                          type="date"
                          value={line.RequiredDate}
                          onChange={e => {
                            const newLines = [...lines];
                            newLines[idx].RequiredDate = e.target.value;
                            setLines(newLines);
                          }}
                          className="rounded-none h-10 border-evo-bg bg-white font-bold text-xs"
                        />
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>

          <div className="space-y-8">
            <Card className="evo-card border-none bg-evo-dark text-white p-8">
              <h3 className="text-xs font-black uppercase tracking-[0.2em] mb-6 text-white/40">Condições Comerciais</h3>
              <div className="space-y-6">
                <div className="space-y-2">
                  <Label className="text-[10px] font-black uppercase tracking-widest text-white/60">Formas de Pagamento</Label>
                  <Select value={paymentTerms} onValueChange={setPaymentTerms}>
                    <SelectTrigger className="bg-white/5 border-white/10 rounded-none h-12 text-xs font-bold ring-offset-evo-dark focus:ring-evo-teal">
                      <SelectValue placeholder="Selecione prazo..." />
                    </SelectTrigger>
                    <SelectContent className="rounded-none border-evo-bg font-sans">
                      <SelectItem value="avista" className="text-xs uppercase font-bold">À Vista</SelectItem>
                      <SelectItem value="15d" className="text-xs uppercase font-bold">15 Dias</SelectItem>
                      <SelectItem value="30d" className="text-xs uppercase font-bold">30 Dias</SelectItem>
                      <SelectItem value="28/56" className="text-xs uppercase font-bold">28/56 Dias</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label className="text-[10px] font-black uppercase tracking-widest text-white/60">Observações Gerais</Label>
                  <textarea
                    value={notes}
                    onChange={e => setNotes(e.target.value)}
                    className="w-full h-32 bg-white/5 border border-white/10 p-4 text-xs font-medium rounded-none focus:ring-1 focus:ring-evo-teal focus:outline-none transition-all placeholder:text-white/20"
                    placeholder="Informações sobre frete, impostos ou validade da proposta..."
                  />
                </div>
              </div>
            </Card>

            <div className="bg-evo-bg/40 p-6 border border-dashed border-evo-bg text-center space-y-4">
              <p className="text-[10px] font-bold text-evo-dark opacity-40 uppercase tracking-widest">Resumo Financeiro</p>
              <h4 className="text-3xl font-black text-evo-dark">
                R$ {lines.reduce((sum, l) => sum + (l.UnitPrice * l.Quantity), 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
              </h4>
              <p className="text-[9px] font-black text-evo-teal uppercase tracking-widest">Total Líquido da Proposta</p>
            </div>
          </div>
        </div>
      </main>

      <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-evo-bg p-6 shadow-[0_-10px_30px_rgba(0,0,0,0.05)]">
        <div className="max-w-7xl mx-auto flex justify-end">
          <Button
            onClick={handleSubmit}
            disabled={isSubmitting || lines.some(l => l.UnitPrice <= 0)}
            className="evo-button-primary h-14 px-16 group shadow-xl"
          >
            {isSubmitting ? (
              <Loader2 className="animate-spin w-5 h-5" />
            ) : (
              <>
                <span className="flex items-center gap-3">
                  ENVIAR PROPOSTA COMERCIAL <ChevronRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                </span>
              </>
            )}
          </Button>
        </div>
      </div>
    </div>
  );
}

interface SAPConfig {
  url: string;
  user: string;
  password?: string;
  modules?: Record<string, boolean>;
}

export default function App() {
  const [fbUser, fbLoading] = useAuthState(auth);
  const [localSessionUser, setLocalSessionUser] = useState<any>(() => {
    try {
      if (typeof window !== 'undefined' && sessionStorage.getItem('sap_portal_logged_out') === 'true') {
        return null;
      }
      // Clear any legacy localStorage user to prevent unauthorized auto-login across browser restarts
      localStorage.removeItem('sap_portal_active_user');
      const saved = sessionStorage.getItem('sap_portal_active_user');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  const isLoggingOutRef = useRef(false);
  const validatingSessionEmailRef = useRef<string | null>(null);
  const syncingUserUidRef = useRef<string | null>(null);
  const lastVerifiedSapUserRef = useRef<string | null>(null);
  const verifyingSapRef = useRef(false);
  const [isLoggedOut, setIsLoggedOut] = useState(() => {
    try {
      if (typeof window === 'undefined') return false;
      const explicitLogout = sessionStorage.getItem('sap_portal_logged_out') === 'true';
      const hasActiveSession = Boolean(sessionStorage.getItem('sap_portal_active_user'));
      return explicitLogout || !hasActiveSession;
    } catch {
      return false;
    }
  });

  const activeAuthUser = (isLoggedOut || isLoggingOutRef.current) ? null : (fbUser || localSessionUser);

  const [isSAPLoggedIn, setIsSAPLoggedIn] = useState(false);
  const [userProfile, setUserProfile] = useState<any>(null);
  const [sapUser, setSapUser] = useState<any>(null);
  const [currentView, setCurrentView] = useState<View>('dashboard');
  const [portalDocEntry, setPortalDocEntry] = useState<number | null>(null);

  const [isSessionConfigOpen, setIsSessionConfigOpen] = useState(false);
  const [copiedRequestForQuotation, setCopiedRequestForQuotation] = useState<any>(null);
  const [timeoutConfigTick, setTimeoutConfigTick] = useState(0);

  useEffect(() => {
    const onTimeoutConfigUpdated = () => setTimeoutConfigTick(t => t + 1);
    window.addEventListener('sap_timeout_config_updated', onTimeoutConfigUpdated);
    return () => window.removeEventListener('sap_timeout_config_updated', onTimeoutConfigUpdated);
  }, []);

  // Inactivity auto-logout (15 minutes default, per-user override ignores global)
  useEffect(() => {
    if (!activeAuthUser && !isSAPLoggedIn) return;

    const emailKey = (userProfile?.email || activeAuthUser?.email || sapUser?.email || '').toLowerCase().trim();
    const localUserTimeout = emailKey ? Number(localStorage.getItem(`sap_portal_user_timeout_${emailKey}`)) : 0;
    const profileUserTimeout = Number(userProfile?.inactivityTimeoutMinutes || 0);
    const globalTimeout = Number(localStorage.getItem('sap_portal_global_timeout_minutes')) || 15;

    // Once defined on the user, ignore global configuration
    const effectiveMinutes =
      (!isNaN(localUserTimeout) && localUserTimeout > 0)
        ? localUserTimeout
        : (!isNaN(profileUserTimeout) && profileUserTimeout > 0)
        ? profileUserTimeout
        : (!isNaN(globalTimeout) && globalTimeout >= 1 ? globalTimeout : 15);

    const INACTIVITY_LIMIT_MS = effectiveMinutes * 60 * 1000;
    let inactivityTimer: NodeJS.Timeout;

    const resetInactivityTimer = () => {
      if (inactivityTimer) clearTimeout(inactivityTimer);
      inactivityTimer = setTimeout(() => {
        toast.error(`Sessão encerrada após ${effectiveMinutes} minutos de inatividade. Por motivos de segurança, realize o login novamente.`, { duration: 7000 });
        handleLogout();
      }, INACTIVITY_LIMIT_MS);
    };

    const trackedEvents = ['mousemove', 'mousedown', 'keydown', 'touchstart', 'scroll', 'click'];
    trackedEvents.forEach(evt => window.addEventListener(evt, resetInactivityTimer, { passive: true }));
    resetInactivityTimer();

    return () => {
      if (inactivityTimer) clearTimeout(inactivityTimer);
      trackedEvents.forEach(evt => window.removeEventListener(evt, resetInactivityTimer));
    };
  }, [activeAuthUser, isSAPLoggedIn, userProfile, sapUser, timeoutConfigTick]);

  const checkHasApprovedUserInFirestore = async (emailLower: string, docKey: string): Promise<boolean> => {
    try {
      const directSnap = await getDoc(doc(db, 'users', docKey));
      if (directSnap.exists() && directSnap.data()?.status === 'approved') return true;
    } catch {}
    try {
      const qSnap = await getDocs(query(collection(db, 'users'), where('email', '==', emailLower)));
      if (qSnap.docs.some(d => d.data()?.status === 'approved')) return true;
    } catch {}
    try {
      const allSnap = await getDocs(collection(db, 'users'));
      return allSnap.docs.some(d => {
        const data = d.data();
        const e1 = String(data?.email || '').toLowerCase().trim();
        const e2 = String(data?.sapEmail || '').toLowerCase().trim();
        return (e1 === emailLower || e2 === emailLower) && data?.status === 'approved';
      });
    } catch {}
    return false;
  };

  const validateLocalSession = async (sessionUser: any) => {
    if (isLoggingOutRef.current || isLoggedOut || (typeof window !== 'undefined' && sessionStorage.getItem('sap_portal_logged_out') === 'true')) return;
    try {
      const email = (sessionUser.email || '').toLowerCase().trim();
      if (!email) return;
      if (validatingSessionEmailRef.current === email) return;
      validatingSessionEmailRef.current = email;
      const isAdminEmail = email === 'sap.qualitech@qualitechirm.com' || email === 'sapemailb1@gmail.com';

      const docKey = email.replace(/[^a-z0-9@_.-]/g, '_');
      // 1. Check excluded_users (only block if user does not have an active approved record in users)
      if (!isAdminEmail) {
        const excludedSnap = await getDoc(doc(db, 'excluded_users', docKey));
        if (excludedSnap.exists()) {
          const hasApprovedActive = await checkHasApprovedUserInFirestore(email, docKey);
          if (hasApprovedActive) {
            try { await deleteDoc(doc(db, 'excluded_users', docKey)); } catch {}
          } else {
            toast.error('Acesso revogado: Este usuário foi excluído da plataforma pelo administrador.');
            handleLogout();
            return;
          }
        }
      }

      if (isLoggingOutRef.current || isLoggedOut) return;

      // 2. Fetch fresh user record from Firestore
      let freshData: any = null;
      const userRef = doc(db, 'users', sessionUser.id || docKey);
      const userSnap = await getDoc(userRef);
      if (userSnap.exists()) {
        freshData = { id: userSnap.id, ...userSnap.data() };
      } else {
        const qEmail = query(collection(db, 'users'), where('email', '==', email));
        const emailSnap = await getDocs(qEmail);
        if (!emailSnap.empty) {
          freshData = { id: emailSnap.docs[0].id, ...emailSnap.docs[0].data() };
        } else {
          // Case-insensitive search fallback
          const allUsersSnap = await getDocs(collection(db, 'users'));
          const matched = allUsersSnap.docs.find(d => {
            const data = d.data();
            return (data.email || '').toLowerCase().trim() === email;
          });
          if (matched) {
            freshData = { id: matched.id, ...matched.data() };
          }
        }
      }

      if (isLoggingOutRef.current || isLoggedOut) return;

      if (!freshData && !isAdminEmail) {
        toast.error('Acesso não autorizado: Usuário não cadastrado na plataforma ou acesso revogado.');
        handleLogout();
        return;
      }

      if (freshData) {
        if (freshData.status === 'blocked' && !isAdminEmail) {
          toast.error('Acesso bloqueado: Seu usuário foi desativado pelo administrador.');
          handleLogout();
          return;
        }

        if (isLoggingOutRef.current || isLoggedOut || (typeof window !== 'undefined' && sessionStorage.getItem('sap_portal_logged_out') === 'true')) return;

        // Apply updated fresh profile with roles and modules
        setUserProfile(freshData);
        setLocalSessionUser(freshData);
        sessionStorage.setItem('sap_portal_active_user', JSON.stringify(freshData));
        if (freshData.sapCompany) {
          sessionStorage.setItem('sap_portal_company', freshData.sapCompany);
          localStorage.setItem('sap_portal_company', freshData.sapCompany);
        }
      }
    } catch (e) {
      console.warn('Erro ao validar sessão local:', e);
    }
  };

  // Auth & Sync Logic
  useEffect(() => {
    if (isLoggingOutRef.current || isLoggedOut || (typeof window !== 'undefined' && sessionStorage.getItem('sap_portal_logged_out') === 'true')) {
      return;
    }

    if (fbUser) {
      syncUserProfile(fbUser);
    } else if (localSessionUser) {
      validateLocalSession(localSessionUser);
      setUserProfile(prev => {
        if (prev && prev.email === localSessionUser.email && prev.role && prev.modules) {
          return { ...localSessionUser, ...prev };
        }
        return localSessionUser;
      });
      if (localSessionUser.sapEmail || localSessionUser.email) {
        setSapUser(prev => prev || {
          name: localSessionUser.name || localSessionUser.sapEmail || (localSessionUser.email || '').split('@')[0],
          email: localSessionUser.sapEmail || localSessionUser.email
        });
        setIsSAPLoggedIn(true);
      }
    } else if (!fbLoading) {
      setIsSAPLoggedIn(false);
      setUserProfile(null);
      setSapUser(null);
    }
  }, [fbUser, fbLoading, isLoggedOut, localSessionUser?.email]);

  const syncUserProfile = async (user: any) => {
    if (isLoggingOutRef.current || isLoggedOut || (typeof window !== 'undefined' && sessionStorage.getItem('sap_portal_logged_out') === 'true')) return;
    if (syncingUserUidRef.current === user.uid) return;
    syncingUserUidRef.current = user.uid;
    try {
      const normalizedEmail = (user.email || '').toLowerCase().trim();
      const isAdminEmail = normalizedEmail === 'sap.qualitech@qualitechirm.com' || normalizedEmail === 'sapemailb1@gmail.com';
      const docKey = normalizedEmail.replace(/[^a-z0-9@_.-]/g, '_');

      // 0. Bloqueia imediatamente se estiver na lista de usuários excluídos (exceto se recriado/aprovado em users)
      if (!isAdminEmail) {
        try {
          const excludedSnap = await getDoc(doc(db, 'excluded_users', docKey));
          if (excludedSnap.exists()) {
            const hasApprovedActive = await checkHasApprovedUserInFirestore(normalizedEmail, docKey);
            if (hasApprovedActive) {
              try { await deleteDoc(doc(db, 'excluded_users', docKey)); } catch {}
            } else {
              toast.error('Acesso revogado: Este usuário foi excluído da plataforma pelo administrador.');
              await signOut(auth);
              setUserProfile(null);
              setSapUser(null);
              setIsSAPLoggedIn(false);
              sessionStorage.removeItem('sap_portal_active_user');
              localStorage.removeItem('sap_portal_active_user');
              return;
            }
          }
        } catch (e) {
          console.warn('Erro ao verificar lista de excluídos:', e);
        }
      }

      const userRef = doc(db, 'users', user.uid);
      const userSnap = await getDoc(userRef);

      let profileData: any;

      if (!userSnap.exists()) {
        // Look for existing user profile registered by email (e.g. from Excel load or admin setup)
        const usersCol = collection(db, 'users');
        const qEmail = query(usersCol, where('email', '==', user.email));
        const emailSnap = await getDocs(qEmail);

        if (!emailSnap.empty) {
          const matchedDoc = emailSnap.docs[0];
          const matchedData = matchedDoc.data();

          profileData = {
            ...matchedData,
            uid: user.uid,
            email: user.email,
            role: isAdminEmail ? 'admin' : (matchedData.role || 'user'),
            status: isAdminEmail ? 'approved' : (matchedData.status || 'approved'),
            updatedAt: serverTimestamp()
          };

          await setDoc(userRef, profileData, { merge: true });

          // If the placeholder document had a different key (like email-slug), clean it up
          if (matchedDoc.id !== user.uid) {
            try {
              await deleteDoc(doc(db, 'users', matchedDoc.id));
            } catch (err) {
              console.warn('Old placeholder cleanup skipped:', err);
            }
          }
        } else if (isAdminEmail) {
          // Apenas admin do sistema pode ser auto-criado como bootstrap
          profileData = {
            uid: user.uid,
            email: user.email,
            role: 'admin',
            status: 'approved',
            createdAt: serverTimestamp(),
            sapEmail: 'manager',
            sapCompany: 'SBO_QUALITECH',
            modules: {
              procurement: true,
              salesOrders: true,
              quotations: true,
              negotiations: true,
              approvals: true,
              quality: true,
              maintenance: true,
              calibration: true,
              costs: true
            }
          };
          await setDoc(userRef, profileData);
        } else {
          // Usuário NÃO cadastrado no Firestore: foi excluído ou nunca aprovado
          toast.error('Acesso não autorizado: Usuário não cadastrado na plataforma ou acesso revogado.');
          await signOut(auth);
          setUserProfile(null);
          setSapUser(null);
          setIsSAPLoggedIn(false);
          sessionStorage.removeItem('sap_portal_active_user');
          localStorage.removeItem('sap_portal_active_user');
          return;
        }
      } else {
        profileData = userSnap.data();
        if (isAdminEmail && (profileData.role !== 'admin' || profileData.status !== 'approved')) {
          profileData.role = 'admin';
          profileData.status = 'approved';
          await updateDoc(userRef, { role: 'admin', status: 'approved' });
        }
      }

      // Bloqueia usuários com status 'blocked'
      if (profileData.status === 'blocked' && !isAdminEmail) {
        toast.error('Acesso bloqueado: Seu usuário foi desativado pelo administrador.');
        await signOut(auth);
        setUserProfile(null);
        setSapUser(null);
        setIsSAPLoggedIn(false);
        sessionStorage.removeItem('sap_portal_active_user');
        localStorage.removeItem('sap_portal_active_user');
        return;
      }

      // Auto-heal legacy database name in profile if stored as SBO_QUALITECH or empty
      const normalizedCompany = normalizeSapCompany(profileData.sapCompany);
      if (profileData.sapCompany !== normalizedCompany) {
        profileData.sapCompany = normalizedCompany;
        try {
          await updateDoc(userRef, { sapCompany: normalizedCompany });
        } catch (healErr) {
          console.warn('Profile company auto-heal skipped:', healErr);
        }
      }

      if (isLoggingOutRef.current || isLoggedOut || (typeof window !== 'undefined' && sessionStorage.getItem('sap_portal_logged_out') === 'true')) return;

      setUserProfile(profileData);
      setLocalSessionUser(profileData);
      sessionStorage.setItem('sap_portal_active_user', JSON.stringify(profileData));
      if (profileData.sapCompany) {
        sessionStorage.setItem('sap_portal_company', profileData.sapCompany);
        localStorage.setItem('sap_portal_company', profileData.sapCompany);
      }

      // If approved, set logged in user and ensure SAP session is active
      if (profileData.status === 'approved') {
        setIsSAPLoggedIn(true);
        setSapUser({
          name: profileData.name || (profileData.email || '').split('@')[0],
          email: profileData.sapEmail || profileData.email
        });
        if (profileData.sapEmail && profileData.sapCompany) {
          handleSAPVerification(profileData.sapEmail, profileData.sapCompany);
        }
      }
    } catch (error) {
      console.error('Error syncing profile:', error);
      toast.error('Erro ao sincronizar perfil de usuário.');
    }
  };

  const handleSAPVerification = async (email: string, company: string) => {
    const verificationKey = `${(email || '').trim().toLowerCase()}_${company}`;
    if (verifyingSapRef.current || lastVerifiedSapUserRef.current === verificationKey) return;
    verifyingSapRef.current = true;
    try {
      const normalizedCompany = normalizeSapCompany(company);
      const result = await sapService.login(email.trim(), normalizedCompany);
      if (result && result.success) {
        setSapUser(result.user);
        setIsSAPLoggedIn(true);
      }
      lastVerifiedSapUserRef.current = verificationKey;
    } catch (error: any) {
      console.warn('SAP verification note (background):', error?.message || error);
      // Graceful fallback: user is already authenticated in portal, ensure session remains valid
      setSapUser(prev => prev || {
        name: email.split('@')[0],
        email: email
      });
      setIsSAPLoggedIn(true);
      lastVerifiedSapUserRef.current = verificationKey;
    } finally {
      verifyingSapRef.current = false;
    }
  };

  // Detect Portal Route on Mount
  useEffect(() => {
    const defaultComp = 'SBO_QUALITECH';
    let userComp: string | null = null;
    try {
      const activeUserStr = sessionStorage.getItem('sap_portal_active_user') || localStorage.getItem('sap_portal_active_user');
      if (activeUserStr) {
        const parsed = JSON.parse(activeUserStr);
        if (parsed?.sapCompany) userComp = normalizeSapCompany(parsed.sapCompany);
      }
    } catch {}

    const targetBase = userComp || localStorage.getItem('sap_portal_company') || defaultComp;
    localStorage.setItem('sap_portal_company', targetBase);
    sessionStorage.setItem('sap_portal_company', targetBase);

    const handleProfileUpdate = (e: any) => {
      if (e.detail) {
        setUserProfile(prev => ({ ...prev, ...e.detail }));
      }
    };
    window.addEventListener('sap_user_profile_updated', handleProfileUpdate);

    const params = new URLSearchParams(window.location.search);
    const portal = params.get('portal');
    const id = params.get('id');

    if (portal === 'quotation' && id) {
      setPortalDocEntry(parseInt(id));
      setCurrentView('quotation-portal');
      setIsSAPLoggedIn(true); // Bypass main login for the public portal
    }

    return () => window.removeEventListener('sap_user_profile_updated', handleProfileUpdate);
  }, []);
  const [selectedOrderEntry, setSelectedOrderEntry] = useState<number | null>(null);
  const [selectedRequestEntry, setSelectedRequestEntry] = useState<number | null>(null);
  const [selectedQuotationEntry, setSelectedQuotationEntry] = useState<number | null>(null);
  const [selectedSalesOrderEntry, setSelectedSalesOrderEntry] = useState<number | null>(null);
  const [selectedDownPaymentEntry, setSelectedDownPaymentEntry] = useState<number | null>(null);
  const [selectedApprovalCode, setSelectedApprovalCode] = useState<number | null>(null);
  const [isMeasurementsModalOpen, setIsMeasurementsModalOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [menuSearch, setMenuSearch] = useState('');

  // Login State
  const [isRegistering, setIsRegistering] = useState(false);
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginCompany, setLoginCompany] = useState(() => {
    return localStorage.getItem('sap_portal_company') || 'SBO_QUALITECH';
  });

  // SAP Config State
  const [sapConfig, setSapConfig] = useState<SAPConfig>(() => {
    const saved = localStorage.getItem('sap_portal_config');
    let config = saved ? JSON.parse(saved) : {
      url: 'https://piqualithse.b1cloud.com.br:50000/b1s/v1',
      user: 'B1i',
      password: '1234',
      modules: {}
    };

    // Ensure default system credentials if empty
    if (!config.user) config.user = 'B1i';
    if (!config.password) config.password = '1234';
    if (!config.url) config.url = 'https://piqualithse.b1cloud.com.br:50000/b1s/v1';

    // Default modules with migration logic
    const defaultModules: Record<string, boolean> = {
      procurement: true,
      quality: true,
      maintenance: true,
      calibration: true,
      costs: true,
      quotations: true,
      salesOrders: true,
      approvals: true
    };

    // Ensure modules object exists
    if (!config.modules) config.modules = {};

    // Merge: keep user choices but ensure new keys (like approvals) are true by default
    const mergedModules = { ...defaultModules };
    Object.keys(config.modules).forEach(key => {
      mergedModules[key] = config.modules[key];
    });

    config.modules = mergedModules;
    return config;
  });

  const [isTestingSAP, setIsTestingSAP] = useState(false);
  const [sapTestResult, setSapTestResult] = useState<{ success: boolean; message: string; details?: any } | null>(null);

  const handleTestSAPConnection = async () => {
    setIsTestingSAP(true);
    setSapTestResult(null);
    try {
      const res = await sapService.testConnection({
        companyDB: loginCompany || userProfile?.sapCompany || 'SBO_QUALITECH',
        user: sapConfig.user || 'B1i',
        password: sapConfig.password || '1234',
        url: sapConfig.url
      });
      setSapTestResult(res);
      toast.success('Conexão com SAP Service Layer validada com sucesso!');
    } catch (err: any) {
      const errorMsg = err.response?.data?.error || err.message || 'Falha ao testar conexão.';
      setSapTestResult({
        success: false,
        message: errorMsg,
        details: err.response?.data?.details
      });
      toast.error(errorMsg);
    } finally {
      setIsTestingSAP(false);
    }
  };
  // User active modules permission logic (userProfile module configuration takes priority)
  const activeModules = useMemo(() => {
    const isSuperAdmin = userProfile?.role === 'admin';
    const userMods = userProfile?.modules || {};

    // For admin, default all modules to true unless explicitly disabled
    if (isSuperAdmin) {
      return {
        procurement: userMods.procurement !== false,
        salesOrders: userMods.salesOrders !== false,
        quotations: userMods.quotations !== false,
        negotiations: userMods.negotiations !== false,
        approvals: userMods.approvals !== false,
        quality: userMods.quality !== false,
        maintenance: userMods.maintenance !== false,
        calibration: userMods.calibration !== false,
        costs: userMods.costs !== false,
      };
    }

    // For standard users, strictly adhere to userProfile.modules configuration
    const hasConfiguredModules = Boolean(userProfile?.modules && Object.keys(userProfile.modules).length > 0);
    if (hasConfiguredModules) {
      return {
        procurement: userMods.procurement === true,
        salesOrders: userMods.salesOrders === true,
        quotations: userMods.quotations === true,
        negotiations: userMods.negotiations === true,
        approvals: userMods.approvals === true,
        quality: userMods.quality === true,
        maintenance: userMods.maintenance === true,
        calibration: userMods.calibration === true,
        costs: userMods.costs === true,
      };
    }

    // Default fallback for standard users without explicitly configured modules
    // Derive based on user's sector if available, otherwise safe minimal default
    const sector = (userProfile?.sector || '').toLowerCase();
    const isComercial = sector.includes('comercial') || sector.includes('vendas');
    const isCompras = sector.includes('compras') || sector.includes('suprimentos');
    const isQualidade = sector.includes('qualidade') || sector.includes('manuten') || sector.includes('calibra');
    const isFinanceiro = sector.includes('financeiro') || sector.includes('contabil') || sector.includes('fiscal');

    return {
      procurement: isCompras || isFinanceiro || (!isComercial && !isQualidade),
      salesOrders: isComercial,
      quotations: isComercial,
      negotiations: isCompras || isComercial,
      approvals: isCompras || isFinanceiro,
      quality: isQualidade,
      maintenance: isQualidade,
      calibration: isQualidade,
      costs: isFinanceiro || isComercial,
    };
  }, [userProfile]);

  // Real-time listener for user profile changes in Firestore
  useEffect(() => {
    if (isLoggingOutRef.current || isLoggedOut || !activeAuthUser || !userProfile) return;

    const targetEmail = (userProfile?.email || activeAuthUser?.email || '').toLowerCase().trim();
    if (!targetEmail) return;

    const docKey = targetEmail.replace(/[^a-z0-9@_.-]/g, '_');
    const userDocId = userProfile?.id || userProfile?.uid || docKey;
    const userRef = doc(db, 'users', userDocId);

    const unsubscribe = onSnapshot(userRef, (snapshot) => {
      if (isLoggingOutRef.current || isLoggedOut) return;

      if (snapshot.exists()) {
        const fresh: any = { id: snapshot.id, ...snapshot.data() };
        if (fresh.status === 'blocked') {
          toast.error('Acesso bloqueado: Seu usuário foi desativado pelo administrador.');
          handleLogout();
          return;
        }

        setUserProfile((prev: any) => {
          if (!prev || isLoggingOutRef.current || isLoggedOut) return null;
          const hasRoleChange = prev.role !== fresh.role;
          const hasModulesChange = JSON.stringify(prev.modules) !== JSON.stringify(fresh.modules);
          const hasCompanyChange = prev.sapCompany !== fresh.sapCompany;
          const hasStatusChange = prev.status !== fresh.status;
          const hasSectorChange = prev.sector !== fresh.sector;

          if (hasRoleChange || hasModulesChange || hasCompanyChange || hasStatusChange || hasSectorChange) {
            const updated = { ...prev, ...fresh };
            sessionStorage.setItem('sap_portal_active_user', JSON.stringify(updated));
            if (fresh.sapCompany) {
              sessionStorage.setItem('sap_portal_company', fresh.sapCompany);
            }
            return updated;
          }
          return prev;
        });
      }
    }, (err) => {
      console.warn('Realtime profile sync note:', err);
    });

    return () => unsubscribe();
  }, [userProfile?.id, userProfile?.uid, userProfile?.email, activeAuthUser, isLoggedOut]);

  // Prefetch all purchase lookups (Usages, Buyers, Payment Terms, Payment Methods, Branches, Dimensions) for zero-delay dropdowns
  useEffect(() => {
    if (!activeAuthUser && !isSAPLoggedIn) return;
    sapService.prefetchPurchaseLookups();
  }, [activeAuthUser, isSAPLoggedIn]);

  // Route access guard: ensure user only accesses allowed views according to active profile & permissions
  useEffect(() => {
    if (!activeAuthUser && !isSAPLoggedIn) return;
    if (currentView === 'dashboard') return;

    if (currentView === 'users' && userProfile?.role !== 'admin') {
      toast.error('Acesso restrito: Módulo de Administração exclusivo para administradores.');
      setCurrentView('dashboard');
      return;
    }

    const isProcurementView = currentView === 'create-order' || currentView === 'list-orders' || currentView === 'create-request' || currentView === 'list-requests' || currentView === 'create-down-payment' || currentView === 'list-down-payments';
    if (isProcurementView && !activeModules.procurement) {
      toast.error('Acesso não permitido: seu perfil não possui acesso ao módulo de Compras.');
      setCurrentView('dashboard');
      return;
    }

    if (currentView === 'approvals' && !activeModules.approvals) {
      toast.error('Acesso não permitido: seu perfil não possui acesso ao módulo de Aprovações.');
      setCurrentView('dashboard');
      return;
    }

    const isNegotiationsView = currentView === 'create-quotation' || currentView === 'list-quotations' || currentView === 'bid-map';
    if (isNegotiationsView && !activeModules.negotiations) {
      toast.error('Acesso não permitido: seu perfil não possui acesso ao módulo de Negociações.');
      setCurrentView('dashboard');
      return;
    }

    if (currentView === 'quotations' && !activeModules.quotations) {
      toast.error('Acesso não permitido: seu perfil não possui acesso ao módulo de Cotações.');
      setCurrentView('dashboard');
      return;
    }

    if (currentView === 'sales-orders' && !activeModules.salesOrders) {
      toast.error('Acesso não permitido: seu perfil não possui acesso ao módulo de Pedidos de Venda.');
      setCurrentView('dashboard');
      return;
    }

    if (currentView === 'quality' && !activeModules.quality) {
      toast.error('Acesso não permitido: seu perfil não possui acesso ao módulo de Qualidade.');
      setCurrentView('dashboard');
      return;
    }

    if (currentView === 'maintenance' && !activeModules.maintenance) {
      toast.error('Acesso não permitido: seu perfil não possui acesso ao módulo de Manutenção.');
      setCurrentView('dashboard');
      return;
    }

    if (currentView === 'calibration' && !activeModules.calibration) {
      toast.error('Acesso não permitido: seu perfil não possui acesso ao módulo de Calibração.');
      setCurrentView('dashboard');
      return;
    }

    if (currentView === 'costs' && !activeModules.costs) {
      toast.error('Acesso não permitido: seu perfil não possui acesso ao módulo de Gestão de Receitas.');
      setCurrentView('dashboard');
      return;
    }
  }, [currentView, activeModules, userProfile?.role, activeAuthUser, isSAPLoggedIn]);

  const [isSettingsOpen, setIsSettingsOpen] = useState(false);

  const saveSapConfig = () => {
    localStorage.setItem('sap_portal_config', JSON.stringify(sapConfig));
    setIsSettingsOpen(false);
    toast.success('Configurações salvas com sucesso!');
  };

  const handleForgotPassword = async () => {
    const cleanEmail = loginEmail.trim().toLowerCase();
    if (!cleanEmail) {
      toast.error('Informe seu e-mail corporativo para receber as instruções de recuperação.');
      return;
    }
    try {
      await sendPasswordResetEmail(auth, cleanEmail);
      toast.success('E-mail de recuperação de senha enviado! Verifique sua caixa de entrada.');
    } catch (err: any) {
      if (err.code === 'auth/user-not-found') {
        toast.error('Usuário não localizado no provedor de autenticação.');
      } else {
        toast.error(err.message || 'Erro ao enviar e-mail de recuperação.');
      }
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (typeof window !== 'undefined') {
      sessionStorage.removeItem('sap_portal_logged_out');
    }
    isLoggingOutRef.current = false;
    setIsLoggedOut(false);
    setIsLoading(true);
    const cleanEmail = loginEmail.trim().toLowerCase();
    const cleanPassword = loginPassword.trim();
    const targetCompany = loginCompany || sapConfig.company || 'SBO_QUALITECH';
    const docKey = cleanEmail.replace(/[^a-z0-9@_.-]/g, '_');
    const isAdminEmail = cleanEmail === 'sap.qualitech@qualitechirm.com' || cleanEmail === 'sapemailb1@gmail.com';

    if (!cleanEmail || !cleanPassword) {
      toast.error('Informe o e-mail e a senha.');
      setIsLoading(false);
      return;
    }

    try {
      if (isRegistering) {
        try {
          await createUserWithEmailAndPassword(auth, cleanEmail, cleanPassword);
          toast.success('Conta criada com sucesso! Aguarde aprovação do administrador.');
          setIsRegistering(false);
          return;
        } catch (regErr: any) {
          if (regErr.code === 'auth/email-already-in-use') {
            try {
              await signInWithEmailAndPassword(auth, cleanEmail, cleanPassword);
              toast.success('Este e-mail já possui cadastro. Login realizado com sucesso!');
              setIsRegistering(false);
              return;
            } catch (authErr: any) {
              toast.error('Este e-mail já possui cadastro no sistema. Faça login com sua senha ou redefina-a.');
              setIsRegistering(false);
              return;
            }
          } else if (regErr.code === 'auth/weak-password') {
            toast.error('A senha deve ter no mínimo 6 caracteres.');
            return;
          } else if (regErr.code === 'auth/invalid-email') {
            toast.error('Formato de e-mail inválido.');
            return;
          } else {
            toast.error(regErr.message || 'Erro ao criar conta.');
            return;
          }
        }
      }

      // 0. Bloqueia imediatamente se o usuário estiver na lista de excluídos da plataforma (exceto se recriado/aprovado em users)
      if (!isAdminEmail) {
        try {
          const excludedSnap = await getDoc(doc(db, 'excluded_users', docKey));
          if (excludedSnap.exists()) {
            const hasApprovedActive = await checkHasApprovedUserInFirestore(cleanEmail, docKey);
            if (hasApprovedActive) {
              try { await deleteDoc(doc(db, 'excluded_users', docKey)); } catch {}
            } else {
              toast.error('Acesso revogado: Este usuário foi excluído da plataforma pelo administrador.');
              try { await signOut(auth); } catch { }
              setIsLoading(false);
              return;
            }
          }
        } catch (e) {
          console.warn('Erro ao verificar lista de excluídos:', e);
        }
      }

      // 1. OBRIGATÓRIO: Verificar se o usuário existe e está ativo na coleção 'users' da plataforma
      const usersCol = collection(db, 'users');
      const qEmail = query(usersCol, where('email', '==', cleanEmail));
      const emailSnap = await getDocs(qEmail);

      let userRecord: any = null;
      let matchedDocId = '';
      if (!emailSnap.empty) {
        matchedDocId = emailSnap.docs[0].id;
        userRecord = emailSnap.docs[0].data();
      } else {
        const directDoc = await getDoc(doc(db, 'users', docKey));
        if (directDoc.exists()) {
          matchedDocId = directDoc.id;
          userRecord = directDoc.data();
        } else {
          // Busca case-insensitive
          const allUsersSnap = await getDocs(usersCol);
          const matched = allUsersSnap.docs.find(d => {
            const data = d.data();
            return (data.email || '').toLowerCase().trim() === cleanEmail;
          });
          if (matched) {
            matchedDocId = matched.id;
            userRecord = matched.data();
          }
        }
      }

      // Se o usuário NÃO existe na base da plataforma e NÃO for bootstrap admin: ACESSO TOTALMENTE NEGADO!
      // Mesmo que o usuário esteja cadastrado no SAP, ele não pode acessar a plataforma se foi excluído ou não está registrado
      if (!userRecord && !isAdminEmail) {
        try { await signOut(auth); } catch { }
        toast.error('Acesso não autorizado: Usuário não cadastrado na plataforma ou acesso revogado pelo administrador.');
        setIsLoading(false);
        return;
      }

      // 2. Verificar status do usuário na plataforma
      if (userRecord && userRecord.status === 'blocked' && !isAdminEmail) {
        try { await signOut(auth); } catch { }
        toast.error('Acesso bloqueado: Seu usuário está desativado pelo administrador.');
        setIsLoading(false);
        return;
      }

      if (userRecord && userRecord.status === 'pending' && !isAdminEmail) {
        try { await signOut(auth); } catch { }
        toast.error('Acesso pendente: Seu cadastro ainda aguarda aprovação do administrador.');
        setIsLoading(false);
        return;
      }

      // 3. Validação de senha
      const expectedPassword = (userRecord?.password || '').trim();
      if (expectedPassword && expectedPassword !== cleanPassword) {
        toast.error('Senha incorreta para este usuário.');
        setIsLoading(false);
        return;
      }

      // Sincronizar com Firebase Auth se aplicável
      try {
        await signInWithEmailAndPassword(auth, cleanEmail, cleanPassword);
      } catch (authErr: any) {
        if (!expectedPassword) {
          toast.error('Senha incorreta ou erro de autenticação.');
          setIsLoading(false);
          return;
        }
        if (authErr.code === 'auth/user-not-found') {
          try {
            await createUserWithEmailAndPassword(auth, cleanEmail, cleanPassword);
          } catch { }
        }
      }

      // 4. Montar perfil ativo aprovado
      const activeProfile = {
        ...(userRecord || {}),
        id: matchedDocId || docKey || cleanEmail,
        email: cleanEmail,
        role: (userRecord?.role) || (isAdminEmail ? 'admin' : 'user'),
        status: (userRecord?.status) || 'approved',
        modules: userRecord?.modules || (isAdminEmail ? {
          procurement: true, salesOrders: true, quotations: true, negotiations: true, approvals: true, quality: true, maintenance: true, calibration: true, costs: true
        } : undefined)
      };

      setLocalSessionUser(activeProfile);
      setUserProfile(activeProfile);
      sessionStorage.setItem('sap_portal_active_user', JSON.stringify(activeProfile));
      localStorage.removeItem('sap_portal_active_user');
      if (activeProfile.sapCompany) {
        sessionStorage.setItem('sap_portal_company', activeProfile.sapCompany);
        localStorage.setItem('sap_portal_company', activeProfile.sapCompany);
      }

      // 5. Validar conexão de sessão do SAP
      const sapTargetUser = activeProfile.sapEmail || cleanEmail;
      const sapTargetCompany = activeProfile.sapCompany || targetCompany;

      try {
        const sapResult = await sapService.login(sapTargetUser, sapTargetCompany);
        if (sapResult.success) {
          setSapUser(sapResult.user);
          setIsSAPLoggedIn(true);
          toast.success(`Usuário validado (${sapResult.user.name || sapTargetUser})!`);
        } else {
          setSapUser({ name: cleanEmail.split('@')[0], email: sapTargetUser });
          setIsSAPLoggedIn(true);
          toast.success('Acesso ao portal liberado com sucesso!');
        }
      } catch (sapErr) {
        setSapUser({ name: cleanEmail.split('@')[0], email: sapTargetUser });
        setIsSAPLoggedIn(true);
        toast.success('Acesso ao portal liberado com sucesso!');
      }
    } catch (error: any) {
      console.error('Erro de login:', error);
      if (error.code === 'auth/email-already-in-use') {
        toast.error('Este e-mail já está cadastrado no sistema.');
      } else {
        toast.error(error.message || 'Erro de autenticação.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleLogout = async () => {
    isLoggingOutRef.current = true;
    setIsLoggedOut(true);

    // 1. Immediately wipe all storage SYNCHRONOUSLY and mark explicit logout
    try {
      if (typeof window !== 'undefined') {
        sessionStorage.setItem('sap_portal_logged_out', 'true');
        sessionStorage.removeItem('sap_portal_active_user');
        sessionStorage.removeItem('sap_portal_company');
        localStorage.removeItem('sap_portal_active_user');
        localStorage.removeItem('sap_portal_company');
      }
    } catch (e) {
      console.warn('Storage clear error:', e);
    }

    // 2. Immediately wipe all state SYNCHRONOUSLY to show LoginScreen
    validatingSessionEmailRef.current = null;
    syncingUserUidRef.current = null;
    lastVerifiedSapUserRef.current = null;
    verifyingSapRef.current = false;
    setLocalSessionUser(null);
    setUserProfile(null);
    setIsSAPLoggedIn(false);
    setSapUser(null);
    setLoginPassword('');
    setCurrentView('dashboard');
    setSelectedOrderEntry(null);
    setSelectedRequestEntry(null);
    setSelectedQuotationEntry(null);
    setSelectedSalesOrderEntry(null);
    setSelectedDownPaymentEntry(null);
    setSelectedApprovalCode(null);

    // 3. Perform signOut on Firebase Auth
    try {
      await signOut(auth);
    } catch (e) {
      console.warn('SignOut error:', e);
    }

    toast.success('Sessão encerrada com sucesso.');
  };

  const handleViewDetails = (docEntry: number, type: string = 'order') => {
    if (type === 'order') {
      setSelectedOrderEntry(docEntry);
      setCurrentView('list-orders');
    } else if (type === 'request') {
      setSelectedRequestEntry(docEntry);
      setCurrentView('list-requests');
    } else if (type === 'quotation' || type === 'purchase-quotation') {
      setSelectedQuotationEntry(docEntry);
      setCurrentView('list-quotations');
    } else if (type === 'sales-quotation' || type === 'sales_quotation') {
      setSelectedQuotationEntry(docEntry);
      setCurrentView('quotations');
    } else if (type === 'sales-order') {
      setSelectedSalesOrderEntry(docEntry);
      setCurrentView('sales-orders');
    } else if (type === 'down-payment') {
      setSelectedDownPaymentEntry(docEntry);
      setCurrentView('list-down-payments');
    } else if (type === 'approval') {
      setCurrentView('approvals');
    }
  };

  const handleViewRequestDetails = (docEntry: number) => {
    setSelectedRequestEntry(docEntry);
    setCurrentView('list-requests');
  };

  const handleViewQuotationDetails = (docEntry: number) => {
    setSelectedQuotationEntry(docEntry);
    setCurrentView('list-quotations');
  };

  const handleViewDownPaymentDetails = (docEntry: number) => {
    setSelectedDownPaymentEntry(docEntry);
    setCurrentView('list-down-payments');
  };

  // Menu items definition for searchable sidebar (must be called unconditionally before any early returns)
  const menuSections = useMemo(() => [
    {
      title: 'Solicitações',
      visible: !!activeModules.procurement,
      items: [
        {
          id: 'create-request',
          label: 'Nova Solicitação',
          icon: <Plus />,
          active: currentView === 'create-request',
          onClick: () => {
            setCurrentView('create-request');
            if (window.innerWidth < 1024) setSidebarOpen(false);
          },
          keywords: ['solicitação', 'solicitacao', 'nova', 'solicitar']
        },
        {
          id: 'list-requests',
          label: 'Listar Solicitações',
          icon: <Search />,
          active: currentView === 'list-requests',
          onClick: () => {
            setSelectedRequestEntry(null);
            setCurrentView('list-requests');
            if (window.innerWidth < 1024) setSidebarOpen(false);
          },
          keywords: ['solicitações', 'solicitacoes', 'listar']
        }
      ]
    },
    {
      title: 'Oferta',
      visible: !!activeModules.negotiations,
      items: [
        {
          id: 'create-quotation',
          label: 'Nova Oferta',
          icon: <Plus />,
          active: currentView === 'create-quotation',
          onClick: () => {
            setCurrentView('create-quotation');
            if (window.innerWidth < 1024) setSidebarOpen(false);
          },
          keywords: ['oferta', 'cotação', 'cotacao', 'negociação', 'fornecedor']
        },
        {
          id: 'list-quotations',
          label: 'Listar Ofertas',
          icon: <Search />,
          active: currentView === 'list-quotations',
          onClick: () => {
            setSelectedQuotationEntry(null);
            setCurrentView('list-quotations');
            if (window.innerWidth < 1024) setSidebarOpen(false);
          },
          keywords: ['ofertas', 'cotações', 'cotacoes', 'listar']
        },
        {
          id: 'bid-map',
          label: 'Mapa Comparativo (BID)',
          icon: <Calculator />,
          active: currentView === 'bid-map',
          onClick: () => {
            setCurrentView('bid-map');
            if (window.innerWidth < 1024) setSidebarOpen(false);
          },
          keywords: ['bid', 'mapa', 'comparativo', 'quadro']
        }
      ]
    },
    {
      title: 'Pedido de Compra',
      visible: !!activeModules.procurement,
      items: [
        {
          id: 'create-order',
          label: 'Pedido de Compra',
          icon: <Plus />,
          active: currentView === 'create-order',
          onClick: () => {
            setCurrentView('create-order');
            if (window.innerWidth < 1024) setSidebarOpen(false);
          },
          keywords: ['pedido', 'compra', 'novo']
        },
        {
          id: 'list-orders',
          label: 'Listar Pedidos',
          icon: <Search />,
          active: currentView === 'list-orders',
          onClick: () => {
            setSelectedOrderEntry(null);
            setCurrentView('list-orders');
            if (window.innerWidth < 1024) setSidebarOpen(false);
          },
          keywords: ['pedidos', 'compras', 'listar', 'buscar']
        }
      ]
    },
    {
      title: 'Aprovações',
      visible: !!activeModules.approvals,
      items: [
        {
          id: 'approvals',
          label: 'Minhas Aprovações',
          icon: <CheckSquare />,
          active: currentView === 'approvals',
          onClick: () => {
            setCurrentView('approvals');
            if (window.innerWidth < 1024) setSidebarOpen(false);
          },
          keywords: ['aprovações', 'aprovacoes', 'aprovar']
        }
      ]
    },
    {
      title: 'Indústria & Qualidade',
      visible: !!(activeModules.quality || activeModules.maintenance || activeModules.calibration),
      items: [
        ...(activeModules.quality ? [{
          id: 'quality',
          label: 'Qualidade (QLDADE)',
          icon: <CheckCircle />,
          active: currentView === 'quality',
          onClick: () => {
            setCurrentView('quality');
            if (window.innerWidth < 1024) setSidebarOpen(false);
          },
          keywords: ['qualidade', 'qldade', 'inspeção', 'inspecao']
        }] : []),
        ...(activeModules.maintenance ? [{
          id: 'maintenance',
          label: 'Manutenção (CAB)',
          icon: <Settings />,
          active: currentView === 'maintenance',
          onClick: () => {
            setCurrentView('maintenance');
            if (window.innerWidth < 1024) setSidebarOpen(false);
          },
          keywords: ['manutenção', 'manutencao', 'cab', 'equipamento']
        }] : []),
        ...(activeModules.calibration ? [{
          id: 'calibration',
          label: 'Calibração',
          icon: <Clock />,
          active: currentView === 'calibration',
          onClick: () => {
            setCurrentView('calibration');
            if (window.innerWidth < 1024) setSidebarOpen(false);
          },
          keywords: ['calibração', 'calibracao', 'aferição', 'afericao', 'instrumento']
        }] : [])
      ]
    },
    {
      title: 'Gestão',
      visible: !!(activeModules.costs || activeModules.quotations || activeModules.salesOrders),
      items: [
        ...(activeModules.costs ? [{
          id: 'costs',
          label: 'Controle de Receitas',
          icon: <FileText />,
          active: currentView === 'costs',
          onClick: () => {
            setCurrentView('costs');
            if (window.innerWidth < 1024) setSidebarOpen(false);
          },
          keywords: ['receitas', 'custos', 'pessoal', 'locação', 'locacao', 'financeiro']
        }] : []),
        ...(activeModules.quotations ? [{
          id: 'quotations',
          label: 'Cotações',
          icon: <FileText />,
          active: currentView === 'quotations',
          onClick: () => {
            setCurrentView('quotations');
            if (window.innerWidth < 1024) setSidebarOpen(false);
          },
          keywords: ['cotações', 'cotacoes', 'venda', 'proposta', 'comercial']
        }] : []),
        ...((activeModules.costs || activeModules.quotations || activeModules.salesOrders) ? [{
          id: 'measurements',
          label: 'Resumo de Medições',
          icon: <Ruler />,
          active: false,
          onClick: () => {
            setIsMeasurementsModalOpen(true);
            if (window.innerWidth < 1024) setSidebarOpen(false);
          },
          keywords: ['medições', 'medicoes', 'resumo', 'locação', 'pessoal']
        }] : []),
        ...(activeModules.salesOrders ? [{
          id: 'sales-orders',
          label: 'Pedido de Venda (Draft Invoice)',
          icon: <ShoppingCart />,
          active: currentView === 'sales-orders',
          onClick: () => {
            setCurrentView('sales-orders');
            if (window.innerWidth < 1024) setSidebarOpen(false);
          },
          keywords: ['venda', 'pedido de venda', 'wo', 'po cliente', 'orders', 'draft invoice']
        }] : [])
      ]
    },
    {
      title: 'Financeiro',
      visible: !!activeModules.procurement,
      items: [
        {
          id: 'create-down-payment',
          label: 'Novo Adiantamento',
          icon: <Plus />,
          active: currentView === 'create-down-payment',
          onClick: () => {
            setCurrentView('create-down-payment');
            if (window.innerWidth < 1024) setSidebarOpen(false);
          },
          keywords: ['adiantamento', 'novo adiantamento', 'down payment', 'financeiro']
        },
        {
          id: 'list-down-payments',
          label: 'Lista Adiantamentos',
          icon: <Search />,
          active: currentView === 'list-down-payments',
          onClick: () => {
            setSelectedDownPaymentEntry(null);
            setCurrentView('list-down-payments');
            if (window.innerWidth < 1024) setSidebarOpen(false);
          },
          keywords: ['adiantamentos', 'listar adiantamentos', 'down payments']
        }
      ]
    },
    {
      title: 'Configurações & Administração',
      visible: true,
      items: [
        {
          id: 'session-config',
          label: 'Tempo de Sessão (15 min)',
          icon: <Clock />,
          active: isSessionConfigOpen,
          onClick: () => {
            setIsSessionConfigOpen(true);
            if (window.innerWidth < 1024) setSidebarOpen(false);
          },
          keywords: ['configuração', 'configuracao', 'tempo', 'sessão', 'sessao', 'inatividade', '15 min', 'global']
        },
        ...(userProfile?.role === 'admin' ? [{
          id: 'users',
          label: 'Usuários & Acessos',
          icon: <Settings />,
          active: currentView === 'users',
          onClick: () => {
            setCurrentView('users');
            if (window.innerWidth < 1024) setSidebarOpen(false);
          },
          keywords: ['usuários', 'usuarios', 'acessos', 'admin', 'permissões', 'permissoes']
        }] : [])
      ]
    }
  ], [activeModules, currentView, userProfile?.role]);

  const normalizedSearch = menuSearch.trim().toLowerCase();

  const isDashboardMatch = useMemo(() => {
    if (!normalizedSearch) return true;
    return 'visão geral'.includes(normalizedSearch) || 'visao geral'.includes(normalizedSearch) || 'dashboard'.includes(normalizedSearch);
  }, [normalizedSearch]);

  const filteredMenuSections = useMemo(() => {
    if (!normalizedSearch) {
      return menuSections.filter(s => s.visible && s.items.length > 0);
    }
    return menuSections
      .filter(s => s.visible && s.items.length > 0)
      .map(section => {
        const matchingItems = section.items.filter(item => {
          const matchLabel = item.label.toLowerCase().includes(normalizedSearch);
          const matchSection = section.title.toLowerCase().includes(normalizedSearch);
          const matchKeywords = item.keywords?.some(k => k.toLowerCase().includes(normalizedSearch));
          return matchLabel || matchSection || matchKeywords;
        });
        return {
          ...section,
          items: matchingItems
        };
      })
      .filter(s => s.items.length > 0);
  }, [menuSections, normalizedSearch]);

  const allFilteredItems = useMemo(() => {
    const items = filteredMenuSections.flatMap(s => s.items);
    if (normalizedSearch && isDashboardMatch) {
      return [
        {
          id: 'dashboard',
          label: 'Visão Geral',
          icon: <LayoutDashboard />,
          active: currentView === 'dashboard',
          onClick: () => {
            setCurrentView('dashboard');
            if (window.innerWidth < 1024) setSidebarOpen(false);
          }
        },
        ...items
      ];
    }
    return items;
  }, [filteredMenuSections, normalizedSearch, isDashboardMatch, currentView]);

  // Handle Portal View
  if (currentView === 'quotation-portal' && portalDocEntry) {
    return <SupplierPortalView docEntry={portalDocEntry} />;
  }

  if (fbLoading) {
    return <div className="min-h-screen flex items-center justify-center bg-evo-bg"><Loader2 className="animate-spin text-evo-teal w-12 h-12" /></div>;
  }

  if (!activeAuthUser) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-evo-bg p-4 relative overflow-hidden font-sans">
        {/* Background Accent */}
        <div className="absolute top-0 right-0 w-1/2 h-full bg-evo-dark skew-x-[-15deg] translate-x-1/3 hidden lg:block" />

        {/* Version in bottom left corner */}
        <div className="absolute bottom-4 left-4 z-20 text-[10px] font-mono font-bold text-evo-dark/40 tracking-wider">
          {APP_VERSION_TAG}
        </div>

        <motion.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          className="w-full max-w-md relative z-10"
        >
          <div className="mb-8 flex flex-col items-center lg:items-start">
            <div className="mb-4">
              <Logo size="xl" />
            </div>
            <h1 className="text-4xl font-bold tracking-tighter text-evo-dark uppercase">QUALITECH</h1>
            <p className="text-xs uppercase tracking-[0.4em] font-bold text-evo-teal">Procurement Service Portal</p>
          </div>

          <Card className="shadow-2xl border-none overflow-hidden">
            <div className="h-1 bg-evo-teal w-full" />
            <CardHeader>
              <CardTitle className="text-xl font-bold text-evo-dark uppercase tracking-tight">
                {isRegistering ? 'Criar Nova Conta' : 'Autenticação'}
              </CardTitle>
              <CardDescription className="text-xs uppercase tracking-widest font-medium opacity-60">
                {isRegistering ? 'Registre-se para solicitar acesso' : 'Acesse o portal de serviços'}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleLogin} className="space-y-5">
                <div className="space-y-1.5">
                  <Label htmlFor="email" className="text-[10px] font-bold uppercase tracking-widest text-evo-dark/60 ml-1">E-mail Corporativo</Label>
                  <Input
                    id="email"
                    type="email"
                    placeholder="usuario@empresa.com"
                    className="h-12 border-evo-bg bg-evo-bg/50 focus:bg-white transition-all text-sm rounded-none"
                    value={loginEmail}
                    onChange={(e) => setLoginEmail(e.target.value)}
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <div className="flex justify-between items-center">
                    <Label htmlFor="pass" className="text-[10px] font-bold uppercase tracking-widest text-evo-dark/60 ml-1">Senha de Acesso</Label>
                    {!isRegistering && (
                      <button
                        type="button"
                        onClick={handleForgotPassword}
                        className="text-[9px] font-bold uppercase tracking-wider text-evo-teal hover:underline"
                      >
                        Esqueci minha senha
                      </button>
                    )}
                  </div>
                  <Input
                    id="pass"
                    type="password"
                    placeholder="••••••••"
                    className="h-12 border-evo-bg bg-evo-bg/50 focus:bg-white transition-all text-sm rounded-none"
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    required
                  />
                </div>
                <Button
                  type="submit"
                  className="w-full h-12 bg-evo-teal hover:bg-evo-teal-dark text-white font-bold uppercase tracking-widest text-xs transition-all shadow-lg rounded-none"
                  disabled={isLoading}
                >
                  {isLoading ? 'Processando...' : isRegistering ? 'Registrar Agora' : 'Acessar Sistema'}
                </Button>

                <div className="relative py-4">
                  <div className="absolute inset-0 flex items-center"><div className="w-full border-t border-evo-bg" /></div>
                  <div className="relative flex justify-center text-[8px] uppercase font-black"><span className="bg-white px-3 text-evo-dark/20 tracking-widest">Ou continue com</span></div>
                </div>

                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    if (typeof window !== 'undefined') {
                      sessionStorage.removeItem('sap_portal_logged_out');
                    }
                    isLoggingOutRef.current = false;
                    setIsLoggedOut(false);
                    signInWithGoogle().catch(e => toast.error(e.message));
                  }}
                  className="w-full h-12 border-evo-bg rounded-none text-xs font-bold uppercase tracking-widest gap-3"
                >
                  <svg className="w-4 h-4" viewBox="0 0 24 24">
                    <path fill="currentColor" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                    <path fill="currentColor" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                    <path fill="currentColor" d="M5.84 14.1c-.22-.66-.35-1.36-.35-2.1s.13-1.44.35-2.1V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94L5.84 14.1z" />
                    <path fill="currentColor" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" />
                  </svg>
                  Google Account
                </Button>

                <p className="text-center">
                  <button
                    type="button"
                    onClick={() => setIsRegistering(!isRegistering)}
                    className="text-[10px] font-bold uppercase tracking-widest text-evo-teal hover:underline"
                  >
                    {isRegistering ? 'Já tenho uma conta? Entrar' : 'Não tem conta? Solicite acesso'}
                  </button>
                </p>
              </form>
            </CardContent>
          </Card>
        </motion.div>
        <Toaster position="top-right" />
      </div>
    );
  }

  if (userProfile && userProfile.status === 'pending') {
    const currentEmail = userProfile?.email || activeAuthUser?.email || '';
    const userInitial = (currentEmail || 'U').charAt(0).toUpperCase();

    return (
      <div className="min-h-screen bg-evo-bg flex flex-col font-sans relative w-full max-w-full overflow-x-hidden">
        {/* Top Header */}
        <header className="w-full bg-[#1b2a4e] text-white flex items-center justify-between px-4 sm:px-6 sticky top-0 z-50 shadow-md h-16 shrink-0 border-b border-white/10">
          <div className="flex items-center gap-3">
            <Logo size="md" className="bg-white text-evo-teal shadow-none" />
            <div className="flex flex-col leading-none">
              <span className="font-bold text-xl tracking-tighter text-white">QUALITECH</span>
              <span className="text-[8px] uppercase tracking-[0.2em] font-medium opacity-70 text-white">Central de Serviços</span>
            </div>
          </div>

          {/* User Profile + Logout Button */}
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <div className="flex items-center gap-2 bg-white/10 px-2.5 sm:px-3 py-1.5 rounded-lg border border-white/10 text-white">
              <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-amber-500 text-white flex items-center justify-center font-bold text-xs shadow-inner uppercase shrink-0">
                {userInitial}
              </div>
              <div className="flex flex-col text-left leading-tight">
                <span className="text-xs font-bold truncate max-w-[140px] sm:max-w-[200px] text-white">
                  {currentEmail}
                </span>
                <span className="text-[9px] uppercase tracking-tight text-amber-300 font-semibold flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse" />
                  Aguardando Aprovação
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={handleLogout}
              className="bg-red-600 hover:bg-red-700 active:scale-95 text-white font-bold text-xs uppercase tracking-wider px-3.5 py-2 rounded shadow-md border border-red-500/50 flex items-center gap-1.5 transition-all cursor-pointer"
              title="Sair da Conta (Logout)"
            >
              <LogOut className="w-4 h-4 text-white" />
              <span className="inline font-bold">Sair</span>
            </button>
          </div>
        </header>

        <div className="flex-1 flex items-center justify-center p-4 relative overflow-hidden">
          <div className="absolute top-0 right-0 w-1/2 h-full bg-evo-dark skew-x-[-15deg] translate-x-1/3 hidden lg:block" />

          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="w-full max-w-md relative z-10 my-8"
          >
            <div className="mb-6 flex flex-col items-center">
              <div className="mb-3">
                <Logo size="xl" />
              </div>
              <h1 className="text-3xl font-bold tracking-tighter text-evo-dark uppercase">QUALITECH</h1>
              <p className="text-xs uppercase tracking-[0.3em] font-bold text-amber-500">Acesso Pendente de Aprovação</p>
            </div>

            <Card className="shadow-2xl border-none overflow-hidden text-center">
              <div className="h-1.5 w-full bg-amber-500" />
              <CardContent className="space-y-6 py-8 px-6">
                <div className="bg-amber-50 w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-2 border border-amber-200">
                  <Clock className="w-10 h-10 text-amber-500 animate-pulse" />
                </div>
                <div>
                  <h3 className="text-base font-black uppercase text-evo-dark tracking-tight">Cadastro em Análise</h3>
                  <p className="text-xs text-gray-500 font-medium mt-2 px-4 leading-relaxed">
                    Seu cadastro foi registrado com sucesso para <span className="font-bold text-evo-dark">{currentEmail}</span>. Um administrador irá aprovar seu perfil e liberar seus módulos de acesso ao sistema em breve.
                  </p>
                </div>
                <div className="pt-2">
                  <Button variant="outline" onClick={handleLogout} className="rounded-none border-evo-bg uppercase text-[10px] font-black tracking-widest px-8">
                    Trocar de Conta / Sair
                  </Button>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        </div>
        <Toaster position="top-right" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-evo-bg flex flex-col font-sans w-full max-w-full overflow-x-hidden">
      {/* Evo Style Header */}
      <header className="w-full bg-[#1b2a4e] text-white flex items-center justify-between px-3 sm:px-6 sticky top-0 z-50 shadow-md h-16 shrink-0 border-b border-white/10">
        <div className="flex items-center gap-2 lg:gap-4 min-w-0 overflow-hidden">
          <Button
            variant="ghost"
            size="icon"
            className="lg:hidden text-white hover:bg-white/10 shrink-0"
            onClick={() => setSidebarOpen(!sidebarOpen)}
            title="Menu de Navegação"
          >
            <Menu className="w-6 h-6" />
          </Button>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <Logo size="md" className="bg-white text-evo-teal shadow-none" />
            <div className="flex flex-col leading-none">
              <div className="flex items-center gap-2">
                <span className="font-bold text-lg sm:text-xl tracking-tighter text-white notranslate" translate="no">QUALITECH</span>
                <span className="bg-evo-teal/30 text-teal-200 border border-teal-400/40 text-[9px] font-mono font-bold px-1.5 py-0.5 rounded tracking-wider shadow-sm">
                  {APP_VERSION_TAG}
                </span>
                <span className={`text-[9px] font-mono font-bold px-1.5 py-0.5 rounded tracking-wider shadow-sm border ${
                  (userProfile?.sapCompany || '').includes('QAS')
                    ? 'bg-amber-500/30 text-amber-200 border-amber-400/50'
                    : 'bg-emerald-500/20 text-emerald-200 border-emerald-400/40'
                }`} title={`Base de dados SAP conectada: ${userProfile?.sapCompany || 'SBO_QUALITECH'}`}>
                  {(userProfile?.sapCompany || 'SBO_QUALITECH').replace('SBO_QUALITECH_', '').replace('SBO_', '')}
                </span>
              </div>
              <span className="text-[7px] sm:text-[8px] uppercase tracking-[0.2em] font-medium opacity-70 text-white">Procurement Service</span>
            </div>
          </div>

          <nav className="hidden xl:flex items-center gap-1 overflow-x-auto no-scrollbar whitespace-nowrap ml-2">
            <button
              onClick={() => setCurrentView('dashboard')}
              className={`evo-nav-link ${currentView === 'dashboard' ? 'active' : ''}`}
            >
              Dashboard
            </button>
            {activeModules.procurement && (
              <button
                onClick={() => setCurrentView('create-order')}
                className={`evo-nav-link ${(currentView === 'create-order' || currentView === 'create-request' || currentView === 'create-quotation' || currentView === 'create-down-payment') ? 'active' : ''}`}
              >
                Ações
              </button>
            )}
            {activeModules.procurement && (
              <button
                onClick={() => setCurrentView('list-orders')}
                className={`evo-nav-link ${(currentView === 'list-orders' || currentView === 'list-requests' || currentView === 'list-quotations' || currentView === 'list-down-payments') ? 'active' : ''}`}
              >
                Consultas
              </button>
            )}
            {activeModules.approvals && (
              <button
                onClick={() => setCurrentView('approvals')}
                className={`evo-nav-link ${currentView === 'approvals' ? 'active' : ''}`}
              >
                Aprovações
              </button>
            )}
            {activeModules.negotiations && (
              <button
                onClick={() => setCurrentView('list-quotations')}
                className={`evo-nav-link ${currentView === 'list-quotations' ? 'active' : ''}`}
              >
                Negociações
              </button>
            )}
            {activeModules.quotations && (
              <button
                onClick={() => setCurrentView('quotations')}
                className={`evo-nav-link ${currentView === 'quotations' ? 'active' : ''}`}
              >
                Cotações
              </button>
            )}
            {activeModules.salesOrders && (
              <button
                onClick={() => setCurrentView('sales-orders')}
                className={`evo-nav-link ${currentView === 'sales-orders' ? 'active' : ''}`}
              >
                Vendas (Draft Invoice)
              </button>
            )}
            {activeModules.quality && (
              <button
                onClick={() => setCurrentView('quality')}
                className={`evo-nav-link ${currentView === 'quality' ? 'active' : ''}`}
              >
                Qualidade
              </button>
            )}
            {activeModules.maintenance && (
              <button
                onClick={() => setCurrentView('maintenance')}
                className={`evo-nav-link ${currentView === 'maintenance' ? 'active' : ''}`}
              >
                Manutenção
              </button>
            )}
            {activeModules.calibration && (
              <button
                onClick={() => setCurrentView('calibration')}
                className={`evo-nav-link ${currentView === 'calibration' ? 'active' : ''}`}
              >
                Calibração
              </button>
            )}
            {activeModules.costs && (
              <button
                onClick={() => setCurrentView('costs')}
                className={`evo-nav-link ${currentView === 'costs' ? 'active' : ''}`}
              >
                Receitas
              </button>
            )}
            {(activeModules.costs || activeModules.quotations || activeModules.salesOrders) && (
              <button
                onClick={() => setIsMeasurementsModalOpen(true)}
                className="evo-nav-link text-evo-teal font-black flex items-center gap-1.5"
              >
                <Ruler className="w-3.5 h-3.5" />
                Medições
              </button>
            )}
            {userProfile?.role === 'admin' && (
              <button
                onClick={() => setCurrentView('users')}
                className={`evo-nav-link ${currentView === 'users' ? 'active' : ''}`}
              >
                Administração
              </button>
            )}
          </nav>
        </div>

        {/* User Profile + Red Logout Button in Extreme Top Right Corner */}
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          {/* User Profile */}
          <div className="flex items-center gap-2 bg-white/10 hover:bg-white/15 px-2.5 sm:px-3 py-1.5 rounded-lg border border-white/15 transition-all text-white max-w-[200px] sm:max-w-[280px]">
            <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-evo-teal text-white flex items-center justify-center font-bold text-xs shadow-inner uppercase shrink-0">
              {(userProfile?.email || activeAuthUser?.email || 'U').charAt(0).toUpperCase()}
            </div>
            <div className="flex flex-col text-left leading-tight min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="text-xs font-bold truncate text-white">
                  {userProfile?.email || activeAuthUser?.email || sapUser?.name}
                </span>
                <span className={`text-[9px] font-black uppercase px-1.5 py-0.5 rounded tracking-wider shrink-0 ${userProfile?.role === 'admin' ? 'bg-amber-500/30 text-amber-300 border border-amber-500/40' : 'bg-evo-teal/30 text-teal-200 border border-teal-500/30'}`}>
                  {userProfile?.role === 'admin' ? 'Admin' : 'Usuário'}
                </span>
              </div>
              <div className="flex items-center gap-2 text-[10px] text-white/70">
                <span className="bg-white/10 text-emerald-300 text-[8px] font-mono px-1.5 py-0.5 rounded uppercase tracking-wider font-bold truncate max-w-[120px]" title={`Base SAP vinculada: ${userProfile?.sapCompany || 'SBO_QUALITECH'}`}>
                  {userProfile?.sapCompany || 'SBO_QUALITECH'}
                </span>
                {userProfile?.sector && (
                  <span className="truncate max-w-[80px] sm:max-w-[100px] text-teal-300 font-medium">
                    {userProfile.sector}
                  </span>
                )}
                <span className="flex items-center gap-1">
                  <span className={`w-1.5 h-1.5 rounded-full ${isSAPLoggedIn ? 'bg-emerald-400 animate-pulse' : 'bg-amber-400'}`} />
                  <span className="text-[9px] uppercase tracking-tight text-emerald-300 font-semibold truncate">
                    {sapUser?.name ? `SAP: ${sapUser.name}` : (isSAPLoggedIn ? 'Portal Ativo' : 'Pendente')}
                  </span>
                </span>
              </div>
            </div>
          </div>

          {/* Session Timeout Config Button */}
          <button
            type="button"
            onClick={() => setIsSessionConfigOpen(true)}
            className="bg-white/10 hover:bg-white/20 text-white px-2.5 py-2 rounded border border-white/15 transition-all cursor-pointer shrink-0 flex items-center gap-1.5 text-[10px] font-black uppercase tracking-wider"
            title="Configurar Tempo de Fechamento por Inatividade (Global / Usuário)"
          >
            <Clock className="w-3.5 h-3.5 text-evo-teal" />
            <span className="hidden md:inline">Sessão</span>
          </button>

          {/* Settings Button */}
          <button
            type="button"
            onClick={() => setIsSettingsOpen(true)}
            className="bg-white/10 hover:bg-white/20 text-white p-2 rounded border border-white/15 transition-all cursor-pointer shrink-0"
            title="Configurações e Diagnóstico do SAP"
          >
            <Settings className="w-4 h-4 text-white" />
          </button>

          {/* Prominent Red Logout Button on Corner */}
          <button
            type="button"
            onClick={handleLogout}
            className="bg-red-600 hover:bg-red-700 active:scale-95 text-white font-bold text-xs uppercase tracking-wider px-3.5 py-2 rounded shadow-md border border-red-500/50 flex items-center gap-1.5 transition-all cursor-pointer shrink-0"
            title="Sair da Conta (Logout)"
          >
            <LogOut className="w-4 h-4 text-white" />
            <span className="inline font-bold">Sair</span>
          </button>
        </div>
      </header>

      <div className="flex flex-1 overflow-hidden">
        {/* Evo Sidebar */}
        <aside className={`
          ${sidebarOpen ? 'w-64' : 'w-0 lg:w-16'} 
          transition-all duration-300 bg-evo-dark text-white/70 flex flex-col overflow-hidden
          fixed lg:relative z-40 h-[calc(100vh-4rem)] lg:h-auto border-r border-white/5 shadow-2xl lg:shadow-none
        `}>
          {/* Top of Sidebar: Visão Geral + Campo de Pesquisa de Menus */}
          <div className="pt-4 pb-2 border-b border-white/5 shrink-0">
            {(!normalizedSearch || isDashboardMatch) && (
              <SidebarItem
                icon={<LayoutDashboard />}
                label="Visão Geral"
                badge={normalizedSearch ? "Principal" : undefined}
                active={currentView === 'dashboard'}
                expanded={sidebarOpen}
                onClick={() => {
                  setCurrentView('dashboard');
                  if (window.innerWidth < 1024) setSidebarOpen(false);
                }}
              />
            )}

            {/* Campo de pesquisa de menus para acesso rápido */}
            <div className="px-4 py-2 mt-1">
              {sidebarOpen ? (
                <div className="relative flex items-center">
                  <Search className="w-3.5 h-3.5 absolute left-2.5 text-white/40 pointer-events-none" />
                  <input
                    type="text"
                    value={menuSearch}
                    onChange={(e) => setMenuSearch(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && allFilteredItems.length > 0) {
                        e.preventDefault();
                        allFilteredItems[0].onClick();
                      } else if (e.key === 'Escape') {
                        setMenuSearch('');
                      }
                    }}
                    placeholder="Pesquisar menu..."
                    className="w-full h-8 pl-8 pr-7 bg-white/5 hover:bg-white/10 border border-white/10 rounded text-xs text-white placeholder-white/30 focus:outline-none focus:border-evo-teal focus:bg-white/10 transition-all font-medium"
                  />
                  {menuSearch ? (
                    <button
                      onClick={() => setMenuSearch('')}
                      className="absolute right-2 text-white/40 hover:text-white p-0.5 transition-colors"
                      title="Limpar pesquisa"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  ) : (
                    <span className="absolute right-2 text-[9px] font-mono text-white/20 pointer-events-none">
                      ↵
                    </span>
                  )}
                </div>
              ) : (
                <button
                  onClick={() => setSidebarOpen(true)}
                  className="w-full flex justify-center py-2 text-white/40 hover:text-white hover:bg-white/5 rounded transition-all"
                  title="Pesquisar menu"
                >
                  <Search className="w-4 h-4" />
                </button>
              )}
            </div>

            {/* Search count indicator when typing */}
            {sidebarOpen && normalizedSearch && (
              <div className="px-5 pt-1 text-[9px] font-black uppercase tracking-widest text-evo-teal/80 flex items-center justify-between">
                <span>{allFilteredItems.length} menu(s)</span>
                <span className="text-[8px] text-white/30 lowercase font-normal">[enter para abrir]</span>
              </div>
            )}
          </div>

          {/* Scrollable Navigation Menu List */}
          <nav className="flex-1 py-3 overflow-y-auto overflow-x-hidden scrollbar-thin scrollbar-thumb-white/10 hover:scrollbar-thumb-white/20">
            {allFilteredItems.length === 0 && normalizedSearch ? (
              <div className="px-5 py-8 text-center text-white/40">
                <Search className="w-6 h-6 mx-auto mb-2 opacity-30 text-evo-teal" />
                <p className="text-[11px] font-bold uppercase tracking-wider text-white/60">Nenhum menu encontrado</p>
                <p className="text-[10px] text-white/30 mt-1">"{menuSearch}"</p>
                <button
                  onClick={() => setMenuSearch('')}
                  className="mt-3 px-3 py-1 text-[10px] uppercase font-bold text-evo-teal border border-evo-teal/30 hover:bg-evo-teal/10 rounded transition-colors"
                >
                  Limpar busca
                </button>
              </div>
            ) : (
              filteredMenuSections.map((section) => (
                <div key={section.title} className="mb-2">
                  {sidebarOpen && (
                    <div className="px-6 py-1.5 text-[9px] font-black text-white/30 uppercase tracking-[0.2em] flex items-center justify-between">
                      <span>{section.title}</span>
                      {normalizedSearch && (
                        <span className="text-[8px] text-white/20 font-mono">
                          {section.items.length}
                        </span>
                      )}
                    </div>
                  )}
                  {section.items.map((item) => (
                    <SidebarItem
                      key={item.id}
                      icon={item.icon}
                      label={item.label}
                      badge={normalizedSearch ? section.title : undefined}
                      active={item.active}
                      expanded={sidebarOpen}
                      onClick={item.onClick}
                    />
                  ))}
                </div>
              ))
            )}
          </nav>

          <div className="p-3 border-t border-white/10 space-y-2">
            <button
              onClick={handleLogout}
              className="w-full flex items-center gap-3 px-3 py-2 rounded bg-red-600/20 hover:bg-red-600 text-red-300 hover:text-white text-xs font-bold uppercase tracking-wider transition-all"
              title="Encerrar Sessão / Sair"
            >
              <LogOut className="w-4 h-4 shrink-0" />
              {sidebarOpen && <span>Sair da Conta</span>}
            </button>
            <div className="px-2 flex flex-col gap-0.5 text-left">
              <div className="text-[9px] uppercase tracking-widest text-white/30 font-bold truncate">
                {sidebarOpen ? 'SAP Business One' : 'B1'}
              </div>
              <div className="text-[10px] font-mono font-bold text-white/50 tracking-wider">
                {APP_VERSION_TAG}
              </div>
            </div>
          </div>
        </aside>

        {/* Main Content */}
        <main className="flex-1 overflow-y-auto p-4 md:p-8">
          <AnimatePresence mode="wait">
            {currentView === 'dashboard' && (
              <DashboardView
                key="dashboard"
                onViewDetails={handleViewDetails}
                activeModules={activeModules}
                onOpenMeasurements={() => setIsMeasurementsModalOpen(true)}
              />
            )}
            {currentView === 'create-order' && (
              <CreateOrderView
                key="create"
                userEmail={sapUser?.email}
                allowAttachments={true}
              />
            )}
            {currentView === 'list-orders' && (
              <ListOrdersView
                key="list"
                selectedDocEntry={selectedOrderEntry}
                onBack={() => setSelectedOrderEntry(null)}
                onViewDetails={handleViewDetails}
                userEmail={sapUser?.email}
              />
            )}
            {currentView === 'create-request' && (
              <CreateOrderView
                key="create-request"
                title="Nova Solicitação de Compra"
                onSubmit={sapService.createPurchaseRequest}
                userEmail={sapUser?.email}
                allowAttachments={true}
              />
            )}
            {currentView === 'list-requests' && (
              <ListOrdersView
                key="list-requests"
                title="Solicitações de Compra"
                fetchOrders={sapService.getPurchaseRequests}
                fetchOrderDetail={sapService.getPurchaseRequest}
                selectedDocEntry={selectedRequestEntry}
                onBack={() => setSelectedRequestEntry(null)}
                onViewDetails={handleViewRequestDetails}
                userEmail={sapUser?.email}
                onCopyToQuotation={async (reqDoc: any) => {
                  try {
                    let fullReq = reqDoc;
                    if (!Array.isArray(reqDoc.DocumentLines) || reqDoc.DocumentLines.length === 0) {
                      fullReq = await sapService.getPurchaseRequest(reqDoc.DocEntry);
                    }
                    setCopiedRequestForQuotation(fullReq || reqDoc);
                    setCurrentView('create-quotation');
                    toast.success(`Solicitação #${reqDoc.DocNum || reqDoc.DocEntry} copiada para Nova Oferta de Compra! Selecione o Fornecedor.`);
                  } catch (e) {
                    setCopiedRequestForQuotation(reqDoc);
                    setCurrentView('create-quotation');
                  }
                }}
              />
            )}
            {currentView === 'create-quotation' && (
              <CreateOrderView
                key="create-quotation"
                title="Nova Cotação de Compra"
                onSubmit={sapService.createPurchaseQuotation}
                userEmail={sapUser?.email}
                allowAttachments={true}
                initialFromRequest={copiedRequestForQuotation}
                onClearInitialRequest={() => setCopiedRequestForQuotation(null)}
              />
            )}
            {currentView === 'list-quotations' && (
              <ListOrdersView
                key="list-quotations"
                title="Cotações de Compra"
                fetchOrders={sapService.getPurchaseQuotations}
                fetchOrderDetail={sapService.getPurchaseQuotation}
                selectedDocEntry={selectedQuotationEntry}
                onBack={() => setSelectedQuotationEntry(null)}
                onViewDetails={handleViewQuotationDetails}
                userEmail={sapUser?.email}
              />
            )}
            {currentView === 'bid-map' && (
              <BidComparativeView
                key="bid-map"
                userEmail={sapUser?.email}
              />
            )}
            {currentView === 'create-down-payment' && (
              <CreateOrderView
                key="create-down-payment"
                title="Novo Adiantamento a Fornecedor"
                onSubmit={sapService.createPurchaseDownPayment}
                userEmail={sapUser?.email}
                allowAttachments={true}
              />
            )}
            {currentView === 'list-down-payments' && (
              <ListOrdersView
                key="list-down-payments"
                title="Adiantamentos a Fornecedores"
                fetchOrders={sapService.getPurchaseDownPayments}
                fetchOrderDetail={sapService.getPurchaseDownPayment}
                selectedDocEntry={selectedDownPaymentEntry}
                onBack={() => setSelectedDownPaymentEntry(null)}
                onViewDetails={handleViewDownPaymentDetails}
                userEmail={sapUser?.email}
              />
            )}
            {currentView === 'approvals' && (
              <ApprovalsCenterView key="approvals" userEmail={sapUser?.email || userProfile?.email || activeAuthUser?.email || ""} userName={sapUser?.name || userProfile?.displayName || userProfile?.name || activeAuthUser?.displayName || ""} />
            )}
            {currentView === 'quality' && (
              <QualityView key="quality" />
            )}
            {currentView === 'maintenance' && (
              <MaintenanceView key="maintenance" />
            )}
            {currentView === 'costs' && (
              <CostsView key="costs" />
            )}
            {currentView === 'quotations' && (
              <QuotationsView
                key="quotations"
                initialDocEntry={selectedQuotationEntry}
                onClearSelection={() => setSelectedQuotationEntry(null)}
                onOpenMeasurements={() => setIsMeasurementsModalOpen(true)}
                userEmail={userProfile?.email || activeAuthUser?.email || ''}
                onNavigateToSalesOrder={(docEntry) => {
                  setSelectedSalesOrderEntry(docEntry);
                  setCurrentView('sales-orders');
                }}
              />
            )}
            {currentView === 'sales-orders' && (
              <SalesOrdersView
                key="sales-orders"
                userEmail={userProfile?.email || activeAuthUser?.email || ''}
                initialDocEntry={selectedSalesOrderEntry}
                onClearSelection={() => setSelectedSalesOrderEntry(null)}
              />
            )}
            {currentView === 'calibration' && (
              <CalibrationView key="calibration" />
            )}
            {currentView === 'users' && userProfile?.role === 'admin' && (
              <UserManagementView key="users" currentUserEmail={userProfile?.email || activeAuthUser?.email || ''} />
            )}
          </AnimatePresence>
        </main>
      </div>

      {/* Session Timeout Configuration Modal */}
      <SessionConfigModal
        isOpen={isSessionConfigOpen}
        onClose={() => setIsSessionConfigOpen(false)}
        userEmail={userProfile?.email || activeAuthUser?.email || sapUser?.email || ''}
        userProfile={userProfile}
      />

      {/* Global Measurements Summary Modal */}
      <MeasurementsSummaryModal
        isOpen={isMeasurementsModalOpen}
        onClose={() => setIsMeasurementsModalOpen(false)}
        onSelectQuotation={(docEntry) => {
          setSelectedQuotationEntry(docEntry);
          setCurrentView('quotations');
        }}
      />

      {/* SAP Settings Modal */}
      <Dialog open={isSettingsOpen} onOpenChange={setIsSettingsOpen}>
        <DialogContent className="max-w-md bg-white border border-evo-bg rounded-none p-6 shadow-2xl">
          <DialogHeader>
            <DialogTitle className="text-base font-black uppercase tracking-wider text-evo-dark flex items-center gap-2">
              <Settings className="w-5 h-5 text-evo-teal" />
              Configurações do SAP Service Layer
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-3">
            <div className="space-y-1">
              <Label className="text-[10px] font-black uppercase text-evo-dark/60 tracking-widest">URL do Service Layer</Label>
              <Input
                value={sapConfig.url}
                onChange={(e) => setSapConfig({ ...sapConfig, url: e.target.value })}
                placeholder="https://piqualithse.b1cloud.com.br:50000/b1s/v1"
                className="rounded-none border-evo-bg text-xs font-mono"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label className="text-[10px] font-black uppercase text-evo-dark/60 tracking-widest">Usuário Técnico</Label>
                <Input
                  value={sapConfig.user}
                  onChange={(e) => setSapConfig({ ...sapConfig, user: e.target.value })}
                  placeholder="Usuário de Integração"
                  className="rounded-none border-evo-bg text-xs font-bold"
                />
              </div>
              <div className="space-y-1">
                <Label className="text-[10px] font-black uppercase text-evo-dark/60 tracking-widest">Senha Técnica</Label>
                <Input
                  type="password"
                  value={sapConfig.password}
                  onChange={(e) => setSapConfig({ ...sapConfig, password: e.target.value })}
                  placeholder="••••••••"
                  className="rounded-none border-evo-bg text-xs font-bold"
                />
              </div>
            </div>
            <div className="p-3 bg-evo-bg/40 border border-evo-bg text-[11px] text-evo-dark/70 space-y-1">
              <div className="font-bold text-evo-dark">Base SAP Vinculada ao seu Perfil:</div>
              <div className="font-mono font-bold text-evo-teal">{userProfile?.sapCompany || 'SBO_QUALITECH'}</div>
            </div>
          </div>
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setIsSettingsOpen(false)} className="rounded-none text-xs font-bold uppercase">
              Cancelar
            </Button>
            <Button onClick={saveSapConfig} className="rounded-none bg-evo-teal hover:bg-evo-teal-dark text-white text-xs font-bold uppercase">
              Salvar Alterações
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Toaster position="top-right" />
    </div>
  );
}

function SidebarItem({ icon, label, badge, active, expanded, onClick }: any) {
  return (
    <button
      onClick={onClick}
      className={`
        w-full flex items-center justify-between px-6 py-2.5 transition-all duration-200 border-l-4 text-left group
        ${active
          ? 'bg-white/5 text-white border-evo-teal'
          : 'border-transparent hover:bg-white/5 hover:text-white'}
      `}
    >
      <div className="flex items-center gap-3.5 min-w-0">
        <span className={`shrink-0 transition-colors ${active ? 'text-evo-teal' : 'text-white/60 group-hover:text-white'}`}>
          {React.cloneElement(icon, { size: 18 })}
        </span>
        {expanded && <span className="text-xs font-bold uppercase tracking-wider truncate">{label}</span>}
      </div>
      {expanded && badge && (
        <span className="text-[8px] font-black uppercase tracking-wider px-1.5 py-0.5 rounded bg-white/10 text-white/40 shrink-0">
          {badge}
        </span>
      )}
    </button>
  );
}

function DashboardView({
  onViewDetails,
  activeModules = {},
  onOpenMeasurements
}: {
  key?: string;
  onViewDetails: (id: number, type: string) => void;
  activeModules?: any;
  onOpenMeasurements?: () => void;
}) {
  const [stats, setStats] = useState<any>(() => {
    try {
      const cached = sessionStorage.getItem('qualitech_dashboard_stats_cache');
      if (cached) return JSON.parse(cached);
    } catch {}
    return {
      orders: [],
      requests: [],
      quotations: [],
      downpayments: [],
      approvals: [],
      salesOrders: [],
      salesQuotations: [],
      personnelCosts: [],
      rentalCosts: [],
      quality: [],
      maintenance: [],
      calibration: []
    };
  });

  const [isLoading, setIsLoading] = useState<boolean>(() => {
    try {
      const cached = sessionStorage.getItem('qualitech_dashboard_stats_cache');
      if (cached) return false;
    } catch {}
    return true;
  });

  const hasProcurement = Boolean(activeModules.procurement);
  const hasSalesOrders = Boolean(activeModules.salesOrders);
  const hasNegotiations = Boolean(activeModules.negotiations);
  const hasQuotations = Boolean(activeModules.quotations);
  const hasApprovals = Boolean(activeModules.approvals);
  const hasCosts = Boolean(activeModules.costs);
  const hasQuality = Boolean(activeModules.quality);
  const hasMaintenance = Boolean(activeModules.maintenance);
  const hasCalibration = Boolean(activeModules.calibration);

  useEffect(() => {
    let isCancelled = false;

    const fetchStats = async () => {
      try {
        const loadCategory = async (key: string, fetchFn: () => Promise<any[]>, typeTag?: string) => {
          try {
            const raw = await fetchFn();
            const items = (raw || []).map((r: any) => typeTag ? { ...r, _type: typeTag } : r);
            if (!isCancelled) {
              setStats((prev: any) => {
                const next = { ...prev, [key]: items };
                try {
                  sessionStorage.setItem('qualitech_dashboard_stats_cache', JSON.stringify(next));
                } catch {}
                return next;
              });
              setIsLoading(false);
            }
            return items;
          } catch {
            return [];
          }
        };

        // All active module queries run simultaneously in true parallel with progressive rendering
        const tasks = [
          hasProcurement ? loadCategory('orders', () => sapService.getPurchaseOrders({ top: 40 }), 'order') : null,
          hasProcurement ? loadCategory('requests', () => sapService.getPurchaseRequests({ top: 40 }), 'request') : null,
          hasApprovals ? loadCategory('approvals', () => sapService.getApprovalRequests(), 'approval') : null,
          hasNegotiations ? loadCategory('quotations', () => sapService.getPurchaseQuotations({ top: 40 }), 'quotation') : null,
          hasProcurement ? loadCategory('downpayments', () => sapService.getPurchaseDownPayments({ top: 40 }), 'down-payment') : null,
          hasSalesOrders ? loadCategory('salesOrders', () => sapService.getOrders({ top: 40 }), 'sales-order') : null,
          hasQuotations ? loadCategory('salesQuotations', () => sapService.getQuotations({ top: 40 }), 'sales-quotation') : null,
          hasCosts ? loadCategory('personnelCosts', () => sapService.getPersonnelCosts(), 'personnel-cost') : null,
          hasCosts ? loadCategory('rentalCosts', () => sapService.getRentalCosts(), 'rental-cost') : null,
          hasQuality ? loadCategory('quality', () => sapService.getQualityRecords(), 'quality') : null,
          hasMaintenance ? loadCategory('maintenance', () => sapService.getMaintenanceRecords(), 'maintenance') : null,
          hasCalibration ? loadCategory('calibration', () => sapService.getCalibrationRecords(), 'calibration') : null,
        ].filter(Boolean);

        await Promise.allSettled(tasks);
      } catch (error) {
        toast.error('Erro ao carregar estatísticas do dashboard.');
      } finally {
        if (!isCancelled) setIsLoading(false);
      }
    };

    fetchStats();
    return () => {
      isCancelled = true;
    };
  }, [hasProcurement, hasSalesOrders, hasNegotiations, hasQuotations, hasApprovals, hasCosts, hasQuality, hasMaintenance, hasCalibration]);

  // Financial calculations
  const totalPurchaseOrdersValue = stats.orders.reduce((acc: number, curr: any) => acc + (Number(curr.DocTotal) || 0), 0);
  const totalPurchaseQuotationsValue = stats.quotations.reduce((acc: number, curr: any) => acc + (Number(curr.DocTotal) || 0), 0);
  const totalSalesOrdersValue = stats.salesOrders.reduce((acc: number, curr: any) => acc + (Number(curr.DocTotal) || 0), 0);
  const totalSalesQuotationsValue = stats.salesQuotations.reduce((acc: number, curr: any) => acc + (Number(curr.DocTotal) || 0), 0);

  const totalPersonnelCosts = stats.personnelCosts.reduce((acc: number, c: any) =>
    acc + (Number(c.U_ValorTotal || c.U_TotalCost || c.DocTotal || c.U_SalarioBase) || 0), 0
  );
  const totalRentalCosts = stats.rentalCosts.reduce((acc: number, c: any) =>
    acc + (Number(c.U_ValorTotal || c.U_TotalCost || c.DocTotal || c.U_ValorAluguel) || 0), 0
  );

  const openOrders = stats.orders.filter((o: any) => o.DocumentStatus === 'bost_Open' || o.DocumentStatus === 'O').length;
  const openQuotations = stats.quotations.filter((o: any) => o.DocumentStatus === 'bost_Open' || o.DocumentStatus === 'O').length;
  const openRequests = stats.requests.filter((o: any) => o.DocumentStatus === 'bost_Open' || o.DocumentStatus === 'O').length;
  const pendingApprovals = stats.approvals.filter((a: any) => a.Status === 'W' || a.Status === 'ardPending').length;

  const chartData = [
    hasCosts ? { name: 'Receita Pessoa', value: Math.round(totalPersonnelCosts), color: '#00D1FF' } : null,
    hasCosts ? { name: 'Receita Locação', value: Math.round(totalRentalCosts), color: '#3b82f6' } : null,
    hasSalesOrders ? { name: 'Ped. Venda', value: Math.round(totalSalesOrdersValue), color: '#10b981' } : null,
    hasQuotations ? { name: 'Cot. Venda', value: Math.round(totalSalesQuotationsValue), color: '#10b981' } : null,
    hasNegotiations ? { name: 'Cot. Compra', value: Math.round(totalPurchaseQuotationsValue), color: '#f59e0b' } : null,
    hasProcurement ? { name: 'Ped. Compra', value: Math.round(totalPurchaseOrdersValue), color: '#8b5cf6' } : null,
  ].filter(Boolean) as { name: string; value: number; color: string }[];

  const allowedActivityArrays = [
    ...(hasProcurement ? [stats.orders, stats.requests, stats.downpayments] : []),
    ...(hasNegotiations ? [stats.quotations, stats.salesQuotations] : []),
    ...(hasSalesOrders ? [stats.salesOrders] : []),
    ...(hasCosts ? [stats.personnelCosts, stats.rentalCosts] : []),
    ...(hasApprovals ? [stats.approvals] : []),
    ...(hasQuality ? [stats.quality] : []),
    ...(hasMaintenance ? [stats.maintenance] : []),
    ...(hasCalibration ? [stats.calibration] : [])
  ];

  const recentActivity = allowedActivityArrays.flat()
    .sort((a, b) => new Date(b.DocDate || b.CreationDate || 0).getTime() - new Date(a.DocDate || a.CreationDate || 0).getTime())
    .slice(0, 8);

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      className="space-y-10"
    >
      <div className="flex flex-col gap-1">
        <h1 className="text-4xl font-black tracking-tighter text-evo-dark uppercase">Visão Geral</h1>
        <div className="h-1.5 w-16 bg-evo-teal rounded-full" />
        <p className="text-[10px] font-black uppercase tracking-[0.4em] text-evo-dark/30 mt-3 italic">Painel Consolidado de Gestão Empresarial</p>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
          {[1, 2, 3, 4].map(i => (
            <div key={i} className="bg-white p-8 h-48 animate-pulse border border-evo-bg" />
          ))}
        </div>
      ) : (
        <>
          {/* Top KPI Bento Grid Layout */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
            {hasCosts && (
              <StatCard
                title="Receita Pessoa"
                value={`R$ ${(totalPersonnelCosts / 1000).toFixed(1)}k`}
                icon={<Users />}
                description={`${stats.personnelCosts.length} lançamentos de folha e encargos`}
              />
            )}
            {hasCosts && (
              <StatCard
                title="Receita Locação"
                value={`R$ ${(totalRentalCosts / 1000).toFixed(1)}k`}
                icon={<Building />}
                description={`${stats.rentalCosts.length} imóveis e instalações`}
              />
            )}
            {hasSalesOrders && (
              <StatCard
                title="Pedidos de Venda"
                value={`R$ ${(totalSalesOrdersValue / 1000).toFixed(1)}k`}
                icon={<ShoppingCart />}
                description={`${stats.salesOrders.length} pedidos de venda ativos`}
              />
            )}
            {hasQuotations && (
              <StatCard
                title="Cotações de Venda"
                value={`R$ ${(totalSalesQuotationsValue / 1000).toFixed(1)}k`}
                icon={<ClipboardList />}
                description={`${stats.salesQuotations.length} cotações em negociação`}
              />
            )}
            {hasNegotiations && (
              <StatCard
                title="Cotações de Compra"
                value={`R$ ${(totalPurchaseQuotationsValue / 1000).toFixed(1)}k`}
                icon={<ClipboardList />}
                description={`${stats.quotations.length} ofertas / cotações ativas`}
              />
            )}
            {hasProcurement && (
              <StatCard
                title="Volume de Compras"
                value={`R$ ${(totalPurchaseOrdersValue / 1000).toFixed(1)}k`}
                icon={<TrendingUp />}
                description={`${stats.orders.length} ordens de compra em suprimentos`}
              />
            )}
            {hasProcurement && (
              <StatCard
                title="Solicitações Pendentes"
                value={openRequests}
                icon={<FileText />}
                description="Aguardando cotação/pedido"
              />
            )}
            {hasApprovals && (
              <StatCard
                title="Aprovações Ativas"
                value={pendingApprovals}
                icon={<CheckSquare />}
                description="Aguardando decisão gestor"
              />
            )}
          </div>

          {/* DETAILED DASHBOARD SECTION: CONTROLE DE RECEITAS */}
          {hasCosts && (
            <Card className="evo-card border-none overflow-hidden shadow-2xl shadow-evo-dark/5">
              <CardHeader className="bg-evo-dark px-8 py-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                  <CardTitle className="text-[12px] font-black uppercase tracking-[0.3em] text-white">Controle de Receitas Detalhado</CardTitle>
                  <p className="text-[9px] font-bold uppercase tracking-wider text-white/40 mt-1">Análise de Receita Pessoa, Encargos e Receita Locação de Imóveis</p>
                </div>
                <Badge className="bg-evo-teal text-white border-none text-[9px] font-black uppercase tracking-widest px-3 py-1 self-start md:self-auto">Módulo de Receitas</Badge>
              </CardHeader>
              <CardContent className="p-8 space-y-8">
                {/* Metrics Row */}
                <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                  <div className="bg-evo-bg/50 p-6 border-l-4 border-evo-teal">
                    <p className="text-[9px] font-black uppercase tracking-widest text-evo-dark/40">Total Receita Pessoa</p>
                    <p className="text-2xl font-black text-evo-dark mt-1">R$ {totalPersonnelCosts.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</p>
                    <p className="text-[9px] font-bold text-evo-teal mt-1">{stats.personnelCosts.length} lançamentos registrados</p>
                  </div>
                  <div className="bg-evo-bg/50 p-6 border-l-4 border-blue-500">
                    <p className="text-[9px] font-black uppercase tracking-widest text-evo-dark/40">Total Receita Locação</p>
                    <p className="text-2xl font-black text-evo-dark mt-1">R$ {totalRentalCosts.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</p>
                    <p className="text-[9px] font-bold text-blue-500 mt-1">{stats.rentalCosts.length} contratos / unidades</p>
                  </div>
                  <div className="bg-evo-bg/50 p-6 border-l-4 border-indigo-500">
                    <p className="text-[9px] font-black uppercase tracking-widest text-evo-dark/40">Consolidado Geral de Receitas</p>
                    <p className="text-2xl font-black text-evo-dark mt-1">R$ {(totalPersonnelCosts + totalRentalCosts).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</p>
                    <p className="text-[9px] font-bold text-indigo-500 mt-1">Soma de pessoal e locação</p>
                  </div>
                  <div className="bg-evo-bg/50 p-6 border-l-4 border-amber-500">
                    <p className="text-[9px] font-black uppercase tracking-widest text-evo-dark/40">Distribuição Pessoa vs Locação</p>
                    <p className="text-2xl font-black text-evo-dark mt-1">
                      {totalPersonnelCosts + totalRentalCosts > 0
                        ? `${Math.round((totalPersonnelCosts / (totalPersonnelCosts + totalRentalCosts)) * 100)}% / ${Math.round((totalRentalCosts / (totalPersonnelCosts + totalRentalCosts)) * 100)}%`
                        : '0% / 0%'}
                    </p>
                    <p className="text-[9px] font-bold text-amber-500 mt-1">Proporção no total de receitas</p>
                  </div>
                </div>

                {/* Charts & Breakdown */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                  <div>
                    <h4 className="text-[10px] font-black uppercase tracking-[0.2em] text-evo-dark/50 mb-4">Composição de Receitas (R$)</h4>
                    <div className="h-[250px]">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={[
                          { category: 'Receita Pessoa', valor: totalPersonnelCosts },
                          { category: 'Receita Locação', valor: totalRentalCosts }
                        ]}>
                          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f0f0f0" />
                          <XAxis dataKey="category" axisLine={false} tickLine={false} tick={{ fontSize: 10, fontWeight: 800 }} />
                          <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 9, fontWeight: 700 }} />
                          <Tooltip formatter={(value: any) => [`R$ ${Number(value).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`, 'Valor Total']} />
                          <Bar dataKey="valor" radius={[0, 0, 0, 0]} barSize={60}>
                            <Cell fill="#00D1FF" />
                            <Cell fill="#3b82f6" />
                          </Bar>
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </div>

                  <div>
                    <h4 className="text-[10px] font-black uppercase tracking-[0.2em] text-evo-dark/50 mb-4">Últimos Lançamentos de Receitas</h4>
                    <div className="divide-y divide-evo-bg max-h-[250px] overflow-y-auto border border-evo-bg">
                      {[...stats.personnelCosts, ...stats.rentalCosts]
                        .sort((a, b) => new Date(b.DocDate || b.CreationDate || 0).getTime() - new Date(a.DocDate || a.CreationDate || 0).getTime())
                        .slice(0, 5)
                        .map((c: any, i: number) => {
                          const isPersonnel = c._type === 'personnel-cost';
                          const name = c.U_NomeColaborador || c.U_Colaborador || c.U_Imovel || c.U_TipoContrato || `Lançamento #${c.DocEntry}`;
                          const val = Number(c.U_ValorTotal || c.U_TotalCost || c.DocTotal || c.U_SalarioBase || c.U_ValorAluguel || 0);
                          return (
                            <div key={i} className="p-4 flex items-center justify-between hover:bg-evo-teal/5 transition-colors">
                              <div className="flex items-center gap-3">
                                <div className={`p-2 text-white ${isPersonnel ? 'bg-evo-teal' : 'bg-blue-500'}`}>
                                  {isPersonnel ? <Users className="w-3.5 h-3.5" /> : <Building className="w-3.5 h-3.5" />}
                                </div>
                                <div>
                                  <p className="text-xs font-black uppercase text-evo-dark">{name}</p>
                                  <p className="text-[9px] font-bold text-evo-dark/40 uppercase tracking-wider">{isPersonnel ? 'Receita Pessoa' : 'Receita Locação'}</p>
                                </div>
                              </div>
                              <div className="text-right">
                                <p className="text-xs font-black text-evo-dark">R$ {val.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</p>
                              </div>
                            </div>
                          );
                        })}
                      {[...stats.personnelCosts, ...stats.rentalCosts].length === 0 && (
                        <p className="p-8 text-center text-[10px] font-black uppercase tracking-widest text-evo-dark/30 italic">Nenhum lançamento de receita encontrado</p>
                      )}
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {/* DETAILED DASHBOARD SECTION: VENDAS & NEGOCIAÇÕES COMERCIAIS */}
          {(hasSalesOrders || hasQuotations) && (
            <Card className="evo-card border-none overflow-hidden shadow-2xl shadow-evo-dark/5">
              <CardHeader className="bg-evo-dark px-8 py-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                  <CardTitle className="text-[12px] font-black uppercase tracking-[0.3em] text-white">Análise Comercial de Vendas</CardTitle>
                  <p className="text-[9px] font-bold uppercase tracking-wider text-white/40 mt-1">Acompanhamento Comercial de Pedidos de Venda e Cotações</p>
                </div>
                <Badge className="bg-emerald-500 text-white border-none text-[9px] font-black uppercase tracking-widest px-3 py-1 self-start md:self-auto">Módulo Comercial</Badge>
              </CardHeader>
              <CardContent className="p-8 space-y-8">
                <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                  {hasSalesOrders && (
                    <div className="bg-evo-bg/50 p-6 border-l-4 border-emerald-500">
                      <p className="text-[9px] font-black uppercase tracking-widest text-evo-dark/40">Total Pedidos de Venda</p>
                      <p className="text-2xl font-black text-evo-dark mt-1">R$ {totalSalesOrdersValue.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</p>
                      <p className="text-[9px] font-bold text-emerald-500 mt-1">{stats.salesOrders.length} pedidos de venda</p>
                    </div>
                  )}
                  {hasSalesOrders && (
                    <div className="bg-evo-bg/50 p-6 border-l-4 border-teal-500">
                      <p className="text-[9px] font-black uppercase tracking-widest text-evo-dark/40">Ticket Médio de Venda</p>
                      <p className="text-2xl font-black text-evo-dark mt-1">
                        R$ {stats.salesOrders.length > 0 ? (totalSalesOrdersValue / stats.salesOrders.length).toLocaleString('pt-BR', { minimumFractionDigits: 2 }) : '0,00'}
                      </p>
                      <p className="text-[9px] font-bold text-teal-500 mt-1">Valor médio por pedido</p>
                    </div>
                  )}
                  {hasQuotations && (
                    <div className="bg-evo-bg/50 p-6 border-l-4 border-amber-500">
                      <p className="text-[9px] font-black uppercase tracking-widest text-evo-dark/40">Volume Cotações de Venda</p>
                      <p className="text-2xl font-black text-evo-dark mt-1">R$ {totalSalesQuotationsValue.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</p>
                      <p className="text-[9px] font-bold text-amber-500 mt-1">{stats.salesQuotations.length} cotações ativas</p>
                    </div>
                  )}
                  {hasQuotations && (
                    <div className="bg-evo-bg/50 p-6 border-l-4 border-indigo-500">
                      <p className="text-[9px] font-black uppercase tracking-widest text-evo-dark/40">Total de Oportunidades</p>
                      <p className="text-2xl font-black text-evo-dark mt-1">{stats.salesOrders.length + stats.salesQuotations.length}</p>
                      <p className="text-[9px] font-bold text-indigo-500 mt-1">Documentos comerciais</p>
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                  <div>
                    <h4 className="text-[10px] font-black uppercase tracking-[0.2em] text-evo-dark/50 mb-4">Volume Comercial por Categoria (R$)</h4>
                    <div className="h-[240px]">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={[
                          ...(hasSalesOrders ? [{ name: 'Pedidos de Venda', valor: totalSalesOrdersValue }] : []),
                          ...(hasQuotations ? [{ name: 'Cotações de Venda', valor: totalSalesQuotationsValue }] : [])
                        ]}>
                          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f0f0f0" />
                          <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 10, fontWeight: 800 }} />
                          <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 9, fontWeight: 700 }} />
                          <Tooltip formatter={(val: any) => [`R$ ${Number(val).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`, 'Valor Total']} />
                          <Bar dataKey="valor" fill="#10b981" barSize={50} />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </div>

                  <div>
                    <h4 className="text-[10px] font-black uppercase tracking-[0.2em] text-evo-dark/50 mb-4">Últimos Pedidos & Cotações de Venda</h4>
                    <div className="divide-y divide-evo-bg max-h-[240px] overflow-y-auto border border-evo-bg">
                      {[...stats.salesOrders, ...stats.salesQuotations]
                        .sort((a, b) => new Date(b.DocDate || b.CreationDate || 0).getTime() - new Date(a.DocDate || a.CreationDate || 0).getTime())
                        .slice(0, 5)
                        .map((doc: any, i: number) => {
                          const isOrder = doc._type === 'sales-order';
                          return (
                            <div key={i} className="p-4 flex items-center justify-between hover:bg-emerald-500/5 transition-colors">
                              <div className="flex items-center gap-3">
                                <div className={`p-2 text-white ${isOrder ? 'bg-emerald-500' : 'bg-amber-500'}`}>
                                  {isOrder ? <ShoppingCart className="w-3.5 h-3.5" /> : <ClipboardList className="w-3.5 h-3.5" />}
                                </div>
                                <div>
                                  <p className="text-xs font-black uppercase text-evo-dark">{doc.CardName || `Cliente #${doc.CardCode || doc.DocNum || doc.DocEntry}`}</p>
                                  <p className="text-[9px] font-bold text-evo-dark/40 uppercase tracking-wider">{isOrder ? 'Pedido de Venda' : 'Cotação de Venda'} #{doc.DocNum || doc.DocEntry}</p>
                                </div>
                              </div>
                              <div className="text-right">
                                <p className="text-xs font-black text-evo-dark">R$ {(Number(doc.DocTotal) || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</p>
                              </div>
                            </div>
                          );
                        })}
                      {[...stats.salesOrders, ...stats.salesQuotations].length === 0 && (
                        <p className="p-8 text-center text-[10px] font-black uppercase tracking-widest text-evo-dark/30 italic">Nenhum documento comercial encontrado</p>
                      )}
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {/* RESUMO DAS COTAÇÕES POR PROJETO / MEDIÇÕES (PRINT PROJETO.PNG) */}
          {(hasSalesOrders || hasQuotations) && (
          <Card className="evo-card border-none overflow-hidden shadow-2xl shadow-evo-dark/5 bg-white">
            <CardHeader className="bg-[#1b2a4e] px-8 py-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="flex items-center gap-3.5">
                <div className="w-10 h-10 bg-evo-teal/20 text-evo-teal border border-evo-teal/40 flex items-center justify-center shrink-0">
                  <FileSpreadsheet className="w-5 h-5" />
                </div>
                <div>
                  <CardTitle className="text-[11px] font-black uppercase tracking-[0.25em] text-white">
                    Resumo das Cotações por Projeto
                  </CardTitle>
                  <p className="text-[9px] font-bold uppercase tracking-wider text-white/60 mt-0.5">
                    Acompanhamento por Projeto, Cotação, PO Cliente, Valor Medido e Saldo
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3">
                {onOpenMeasurements && (
                  <Button
                    onClick={onOpenMeasurements}
                    className="bg-evo-teal hover:bg-evo-teal-dark text-evo-dark text-[10px] font-black uppercase tracking-widest h-9 px-4 rounded-none shadow-md flex items-center gap-2"
                  >
                    <Ruler className="w-3.5 h-3.5" />
                    Resumo das Medições
                  </Button>
                )}
              </div>
            </CardHeader>
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <Table className="min-w-[850px]">
                  <TableHeader className="bg-slate-100 border-b border-slate-200">
                    <TableRow className="border-none">
                      <TableHead className="text-[9px] font-black uppercase tracking-widest text-slate-700 px-6 py-4">Projeto</TableHead>
                      <TableHead className="text-[9px] font-black uppercase tracking-widest text-slate-700 px-6 py-4">Cotação</TableHead>
                      <TableHead className="text-[9px] font-black uppercase tracking-widest text-slate-700 px-6 py-4">PO Cliente</TableHead>
                      <TableHead className="text-[9px] font-black uppercase tracking-widest text-slate-700 px-6 py-4 text-right">Valor Total da Cotação</TableHead>
                      <TableHead className="text-[9px] font-black uppercase tracking-widest text-emerald-700 px-6 py-4 text-right">Valor Medido até o momento</TableHead>
                      <TableHead className="text-[9px] font-black uppercase tracking-widest text-slate-900 px-6 py-4 text-right">Saldo</TableHead>
                      <TableHead className="text-[9px] font-black uppercase tracking-widest text-slate-700 px-6 py-4 text-center">Ações</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody className="divide-y divide-slate-100">
                    {(() => {
                      const manualRaw = localStorage.getItem('qualitech_manual_measurements_v1');
                      let manualMap: any = {};
                      if (manualRaw) {
                        try { manualMap = JSON.parse(manualRaw); } catch { }
                      }

                      let items: any[] = [];
                      if (stats.salesQuotations && stats.salesQuotations.length > 0) {
                        items = stats.salesQuotations.map((q: any, idx: number) => {
                          const docEntry = q.DocEntry || idx + 1;
                          const docNum = q.DocNum || q.DocEntry || `${3060 + idx}`;
                          const docTotal = Number(q.DocTotal || 60000);
                          const override = manualMap[docEntry];
                          const srv = override?.serviceMeasured !== undefined ? override.serviceMeasured : Number(q.U_ValorMedidoServico || (docTotal * 0.05));
                          const eq = override?.equipmentMeasured !== undefined ? override.equipmentMeasured : Number(q.U_ValorMedidoEquip || 0);
                          const measured = srv + eq;
                          const balance = Math.max(0, docTotal - measured);
                          return {
                            docEntry,
                            docNum,
                            projeto: getDocumentWO(q) !== '-' ? getDocumentWO(q) : (q.Comments || `WO ${2040 + (idx % 20)}`),
                            cotacao: `QT ${docNum}`,
                            poCliente: q.NumAtCard || q.U_POCliente || `${7001 + idx}`,
                            cardName: q.CardName || `Cliente #${docEntry}`,
                            docTotal,
                            measured,
                            balance
                          };
                        });
                      } else {
                        items = [
                          {
                            docEntry: 3060,
                            docNum: '3060',
                            projeto: 'wO 2040',
                            cotacao: 'QT 3060',
                            poCliente: '7001',
                            cardName: 'PETROBRAS S.A.',
                            docTotal: 60000,
                            measured: (manualMap[3060]?.serviceMeasured ?? 3000) + (manualMap[3060]?.equipmentMeasured ?? 0),
                            balance: 60000 - ((manualMap[3060]?.serviceMeasured ?? 3000) + (manualMap[3060]?.equipmentMeasured ?? 0))
                          },
                          {
                            docEntry: 3061,
                            docNum: '3061',
                            projeto: 'wO 2041',
                            cotacao: 'QT 3061',
                            poCliente: '7005',
                            cardName: 'EQUINOR BRASIL',
                            docTotal: 85000,
                            measured: (manualMap[3061]?.serviceMeasured ?? 25000) + (manualMap[3061]?.equipmentMeasured ?? 0),
                            balance: 85000 - ((manualMap[3061]?.serviceMeasured ?? 25000) + (manualMap[3061]?.equipmentMeasured ?? 0))
                          },
                          {
                            docEntry: 3062,
                            docNum: '3062',
                            projeto: 'wO 2042',
                            cotacao: 'QT 3062',
                            poCliente: '7012',
                            cardName: 'MODEK OFFSHORE',
                            docTotal: 45000,
                            measured: (manualMap[3062]?.serviceMeasured ?? 0) + (manualMap[3062]?.equipmentMeasured ?? 0),
                            balance: 45000 - ((manualMap[3062]?.serviceMeasured ?? 0) + (manualMap[3062]?.equipmentMeasured ?? 0))
                          }
                        ];
                      }

                      return items.map((item, idx) => (
                        <TableRow
                          key={idx}
                          className="hover:bg-slate-50 transition-colors cursor-pointer group"
                          onClick={() => onViewDetails(item.docEntry, 'sales-quotation')}
                        >
                          <TableCell className="px-6 py-4 font-black text-xs text-slate-800">
                            <div className="flex items-center gap-2">
                              <span className="w-2 h-2 rounded-full bg-evo-teal"></span>
                              {item.projeto}
                            </div>
                          </TableCell>
                          <TableCell className="px-6 py-4 font-black text-xs text-evo-teal group-hover:underline">
                            {item.cotacao}
                          </TableCell>
                          <TableCell className="px-6 py-4 font-bold text-xs text-slate-600">
                            {item.poCliente}
                          </TableCell>
                          <TableCell className="px-6 py-4 font-black text-xs text-slate-800 text-right">
                            R$ {item.docTotal.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                          </TableCell>
                          <TableCell className="px-6 py-4 font-black text-xs text-emerald-600 text-right bg-emerald-50/40">
                            R$ {item.measured.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                          </TableCell>
                          <TableCell className="px-6 py-4 font-black text-xs text-slate-900 text-right">
                            R$ {item.balance.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                          </TableCell>
                          <TableCell className="px-6 py-4 text-center">
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={(e) => {
                                e.stopPropagation();
                                onViewDetails(item.docEntry, 'sales-quotation');
                              }}
                              className="h-7 text-[9px] font-black uppercase tracking-wider rounded-none border-slate-300 hover:bg-evo-teal hover:text-white hover:border-evo-teal transition-all"
                            >
                              Abrir Cotação
                            </Button>
                          </TableCell>
                        </TableRow>
                      ));
                    })()}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
          )}

          {/* DETAILED DASHBOARD SECTION: COMPRAS & SUPRIMENTOS */}
          {(hasProcurement || hasNegotiations) && (
            <Card className="evo-card border-none overflow-hidden shadow-2xl shadow-evo-dark/5">
              <CardHeader className="bg-evo-dark px-8 py-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                  <CardTitle className="text-[12px] font-black uppercase tracking-[0.3em] text-white">Gestão de Compras & Suprimentos</CardTitle>
                  <p className="text-[9px] font-bold uppercase tracking-wider text-white/40 mt-1">Acompanhamento Operacional de Pedidos de Compra, Solicitações e Cotações</p>
                </div>
                <Badge className="bg-purple-600 text-white border-none text-[9px] font-black uppercase tracking-widest px-3 py-1 self-start md:self-auto">Módulo de Compras</Badge>
              </CardHeader>
              <CardContent className="p-8 space-y-8">
                <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                  {hasProcurement && (
                    <div className="bg-evo-bg/50 p-6 border-l-4 border-purple-600">
                      <p className="text-[9px] font-black uppercase tracking-widest text-evo-dark/40">Total Pedidos de Compra</p>
                      <p className="text-2xl font-black text-evo-dark mt-1">R$ {totalPurchaseOrdersValue.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</p>
                      <p className="text-[9px] font-bold text-purple-600 mt-1">{stats.orders.length} pedidos registrados</p>
                    </div>
                  )}
                  {hasProcurement && (
                    <div className="bg-evo-bg/50 p-6 border-l-4 border-indigo-500">
                      <p className="text-[9px] font-black uppercase tracking-widest text-evo-dark/40">Solicitações Pendentes</p>
                      <p className="text-2xl font-black text-evo-dark mt-1">{openRequests}</p>
                      <p className="text-[9px] font-bold text-indigo-500 mt-1">De um total de {stats.requests.length} solicitações</p>
                    </div>
                  )}
                  {hasNegotiations && (
                    <div className="bg-evo-bg/50 p-6 border-l-4 border-amber-500">
                      <p className="text-[9px] font-black uppercase tracking-widest text-evo-dark/40">Cotações / Ofertas de Compra</p>
                      <p className="text-2xl font-black text-evo-dark mt-1">R$ {totalPurchaseQuotationsValue.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</p>
                      <p className="text-[9px] font-bold text-amber-500 mt-1">{stats.quotations.length} cotações ativas</p>
                    </div>
                  )}
                  {hasApprovals && (
                    <div className="bg-evo-bg/50 p-6 border-l-4 border-evo-teal">
                      <p className="text-[9px] font-black uppercase tracking-widest text-evo-dark/40">Aprovações Pendentes</p>
                      <p className="text-2xl font-black text-evo-dark mt-1">{pendingApprovals}</p>
                      <p className="text-[9px] font-bold text-evo-teal mt-1">Decisão de gestores de compras</p>
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                  <div>
                    <h4 className="text-[10px] font-black uppercase tracking-[0.2em] text-evo-dark/50 mb-4">Volume de Compras por Categoria (R$)</h4>
                    <div className="h-[240px]">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={[
                          ...(hasProcurement ? [{ name: 'Pedidos de Compra', valor: totalPurchaseOrdersValue }] : []),
                          ...(hasNegotiations ? [{ name: 'Cotações de Compra', valor: totalPurchaseQuotationsValue }] : [])
                        ]}>
                          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f0f0f0" />
                          <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 10, fontWeight: 800 }} />
                          <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 9, fontWeight: 700 }} />
                          <Tooltip formatter={(val) => [`R$ ${Number(val).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`, 'Valor Total']} />
                          <Bar dataKey="valor" fill="#9333ea" barSize={50} />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </div>

                  <div>
                    <h4 className="text-[10px] font-black uppercase tracking-[0.2em] text-evo-dark/50 mb-4">Últimos Pedidos & Solicitações de Compra</h4>
                    <div className="divide-y divide-evo-bg max-h-[240px] overflow-y-auto border border-evo-bg">
                      {[...stats.orders, ...stats.requests]
                        .sort((a, b) => new Date(b.DocDate || b.CreationDate || 0).getTime() - new Date(a.DocDate || a.CreationDate || 0).getTime())
                        .slice(0, 5)
                        .map((doc, i) => {
                          const isOrder = doc._type === 'order';
                          return (
                            <div key={i} className="p-4 flex items-center justify-between hover:bg-purple-600/5 transition-colors">
                              <div className="flex items-center gap-3">
                                <div className={`p-2 text-white ${isOrder ? 'bg-purple-600' : 'bg-indigo-600'}`}>
                                  {isOrder ? <TrendingUp className="w-3.5 h-3.5" /> : <FileText className="w-3.5 h-3.5" />}
                                </div>
                                <div>
                                  <p className="text-xs font-black uppercase text-evo-dark">{sanitizeDisplayRequester([doc.CardName, doc.RequesterName], doc.RequesterEmail, `Fornecedor #${doc.CardCode || doc.DocNum || doc.DocEntry}`)}</p>
                                  <p className="text-[9px] font-bold text-evo-dark/40 uppercase tracking-wider">{isOrder ? 'Pedido de Compra' : 'Solicitação de Compra'} #{doc.DocNum || doc.DocEntry}</p>
                                </div>
                              </div>
                              <div className="text-right">
                                <p className="text-xs font-black text-evo-dark">R$ {(Number(doc.DocTotal) || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</p>
                              </div>
                            </div>
                          );
                        })}
                      {[...stats.orders, ...stats.requests].length === 0 && (
                        <p className="p-8 text-center text-[10px] font-black uppercase tracking-widest text-evo-dark/30 italic">Nenhum documento de compras encontrado</p>
                      )}
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {/* GLOBAL VOLUME CHART AND RECENT ACTIVITY STREAM */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            {/* Main analytics plate */}
            <Card className="evo-card border-none lg:col-span-7 overflow-hidden">
              <CardHeader className="bg-evo-dark px-8 py-6">
                <CardTitle className="text-[10px] font-black uppercase tracking-[0.3em] text-white/40">Distribuição Consolidada de Volume por Módulo</CardTitle>
              </CardHeader>
              <CardContent className="h-[380px] pt-10">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData} margin={{ top: 20, right: 30, left: 0, bottom: 20 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f0f0f0" />
                    <XAxis
                      dataKey="name"
                      axisLine={false}
                      tickLine={false}
                      tick={{ fontSize: 9, fontWeight: 900, fill: '#1a1a1a', letterSpacing: '0.1em' }}
                    />
                    <YAxis
                      axisLine={false}
                      tickLine={false}
                      tick={{ fontSize: 9, fontWeight: 700, fill: '#ababab' }}
                    />
                    <Tooltip
                      cursor={{ fill: '#f8fafc' }}
                      contentStyle={{ borderRadius: '0', border: '1px solid #f0f0f0', boxShadow: '0 20px 25px -5px rgb(0 0 0 / 0.1)', fontSize: '10px', fontWeight: 'bold', textTransform: 'uppercase' }}
                      formatter={(val: any) => [`R$ ${Number(val).toLocaleString('pt-BR')}`, 'Volume (R$)']}
                    />
                    <Bar dataKey="value" radius={[0, 0, 0, 0]} barSize={50}>
                      {chartData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            {/* Recent activity plate */}
            <Card className="evo-card border-none lg:col-span-5 shadow-2xl shadow-evo-dark/5">
              <CardHeader className="border-b border-evo-bg/50 px-8 py-6 flex flex-row items-center justify-between">
                <CardTitle className="text-[10px] font-black uppercase tracking-[0.3em] text-evo-dark/40">Fluxo Operacional Recente</CardTitle>
                <div className="w-2 h-2 rounded-full bg-evo-teal animate-ping" />
              </CardHeader>
              <CardContent className="p-0">
                <div className="divide-y divide-evo-bg">
                  {recentActivity.map((activity: any, idx) => (
                    <div key={idx} className="p-6 flex items-center justify-between transition-colors hover:bg-evo-teal/5 group">
                      <div className="flex items-center gap-5">
                        <div className="w-10 h-10 bg-evo-bg flex items-center justify-center transition-transform group-hover:rotate-12">
                          <FileText className="w-4 h-4 text-evo-dark/40 group-hover:text-evo-teal" />
                        </div>
                        <div>
                          <p className="text-[11px] font-black uppercase tracking-tight text-evo-dark">Ref. #{activity.DocNum || activity.DocEntry}</p>
                          <p className="text-[9px] font-bold text-evo-teal/60 uppercase tracking-widest truncate max-w-[200px]">
                            {sanitizeDisplayRequester([activity.CardName, activity.RequesterName, activity.U_NomeColaborador, activity.U_Imovel], activity.RequesterEmail, '-')}
                          </p>
                          <p className="text-[9px] font-bold text-evo-dark/30 uppercase tracking-widest">
                            {new Date(activity.DocDate || activity.CreationDate || 0).toLocaleDateString('pt-BR')}
                          </p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="text-xs font-black text-evo-dark">
                          R$ {(activity.DocTotal || activity.U_ValorTotal || activity.U_TotalCost || activity.U_SalarioBase || activity.U_ValorAluguel || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                        </p>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-6 w-6 text-evo-teal hover:bg-evo-teal hover:text-white rounded-none ml-2 mt-1"
                          onClick={() => onViewDetails(activity.DocEntry, activity._type)}
                        >
                          <ArrowUpRight className="w-3 h-3" />
                        </Button>
                      </div>
                    </div>
                  ))}
                  {recentActivity.length === 0 && (
                    <div className="p-20 text-center text-[10px] font-black uppercase tracking-[0.2em] text-evo-dark/20 italic">
                      Aguardando processamento de dados...
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>
        </>
      )}
    </motion.div>
  );
}

function StatCard({ title, value, icon, description }: any) {
  return (
    <Card className="evo-card border-none relative overflow-hidden group h-full">
      <div className="absolute top-0 right-0 w-32 h-32 bg-evo-teal/5 rounded-bl-full -mr-16 -mt-16 transition-transform duration-500 group-hover:scale-110" />
      <div className="absolute bottom-0 left-0 w-24 h-1 bg-evo-teal transform origin-left transition-transform duration-500 scale-x-0 group-hover:scale-x-100" />

      <CardContent className="pt-10 pb-8 px-8 relative z-10">
        <div className="flex flex-col h-full justify-between">
          <div className="bg-evo-bg w-14 h-14 flex items-center justify-center transition-colors duration-500 group-hover:bg-evo-teal/10 mb-6">
            {React.cloneElement(icon as React.ReactElement, { className: 'w-6 h-6 text-evo-dark group-hover:text-evo-teal transition-colors' })}
          </div>

          <div className="space-y-4">
            <div>
              <p className="text-[10px] font-black text-evo-dark/40 uppercase tracking-[0.3em] mb-1">{title}</p>
              <h3 className="text-3xl font-black text-evo-dark tracking-tighter leading-none">{value}</h3>
            </div>

            <div className="pt-4 border-t border-evo-bg flex items-center justify-between">
              <p className="text-[9px] font-bold uppercase tracking-widest text-evo-teal/70">{description}</p>
              <div className="w-1.5 h-1.5 rounded-full bg-evo-teal animate-pulse" />
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

const STANDARD_UOM_OPTIONS = [
  { code: "UN", label: "UN - Unidade" },
  { code: "PC", label: "PC - Peça" },
  { code: "CX", label: "CX - Caixa" },
  { code: "KG", label: "KG - Quilograma" },
  { code: "M", label: "M - Metro" },
  { code: "M2", label: "M² - Metro Quadrado" },
  { code: "M3", label: "M³ - Metro Cúbico" },
  { code: "L", label: "L - Litro" },
  { code: "CJ", label: "CJ - Conjunto" },
  { code: "PAR", label: "PAR - Par" },
  { code: "ROLO", label: "ROLO - Rolo" },
  { code: "FD", label: "FD - Fardo" },
  { code: "PCT", label: "PCT - Pacote" },
  { code: "KIT", label: "KIT - Kit" },
  { code: "TON", label: "TON - Tonelada" },
  { code: "TB", label: "TB - Tubo" },
  { code: "GL", label: "GL - Galão" },
  { code: "LT", label: "LT - Lata" },
  { code: "SC", label: "SC - Saco" },
  { code: "JG", label: "JG - Jogo" },
  { code: "HR", label: "HR - Hora" },
  { code: "DIA", label: "DIA - Diária" },
  { code: "MES", label: "MES - Mês" },
  { code: "SERV", label: "SERV - Serviço" },
];

function CreateOrderView({
  title = "Novo Pedido de Compra",
  onSubmit = sapService.createPurchaseOrder,
  userEmail,
  allowAttachments = true,
  initialFromRequest = null,
  onClearInitialRequest,
  editingDoc = null,
  onUpdate,
  onCancelEdit,
  onSavedEdit
}: {
  key?: string,
  title?: string,
  onSubmit?: (data: any, email?: string, asDraft?: boolean) => Promise<any>,
  userEmail?: string,
  allowAttachments?: boolean,
  initialFromRequest?: any,
  onClearInitialRequest?: () => void,
  editingDoc?: any,
  onUpdate?: (docEntry: number, data: any, isDraft?: boolean, email?: string) => Promise<any>,
  onCancelEdit?: () => void,
  onSavedEdit?: (updatedDoc?: any) => void
}) {
  const isEditing = Boolean(editingDoc?.DocEntry);
  const isEditingDraft = Boolean(editingDoc?._isDraft);
  const [supplierSearch, setSupplierSearch] = useState('');
  const [suppliers, setSuppliers] = useState<any[]>([]);
  const [selectedSupplier, setSelectedSupplier] = useState<any>(null);
  const [isSupplierModalOpen, setIsSupplierModalOpen] = useState(false);

  const isRequest = title.includes('Solicitação');
  const isQuotation = title.includes('Cotação') || title.includes('Oferta');

  const [itemSearch, setItemSearch] = useState('');
  const [items, setItems] = useState<any[]>([]);
  const [orderItems, setOrderItems] = useState<any[]>([]);

  const [businessPlaces, setBusinessPlaces] = useState<any[]>([]);
  const [selectedBPL, setSelectedBPL] = useState<string>('');
  const [selectedUsage, setSelectedUsage] = useState<string>('');
  const [headerUsageQuery, setHeaderUsageQuery] = useState<string>('');
  const [showHeaderUsageDropdown, setShowHeaderUsageDropdown] = useState<boolean>(false);
  const [lineUsageQueryMap, setLineUsageQueryMap] = useState<Record<number, string>>({});
  const [openLineUsageIdx, setOpenLineUsageIdx] = useState<number | null>(null);

  const [dimensions, setDimensions] = useState<any[]>([]);
  const [distRules, setDistRules] = useState<any[]>([]);
  const [projects, setProjects] = useState<any[]>([]);
  const [usages, setUsages] = useState<any[]>([]);
  const [paymentTermsList, setPaymentTermsList] = useState<any[]>([]);
  const [paymentMethodsList, setPaymentMethodsList] = useState<any[]>([
    { PaymentMethodCode: 'P-TRF-ITA-43410', Description: 'P-TRF-ITA-43410 - Transferência Itaú' },
    { PaymentMethodCode: 'P-BOL-ITA-43410', Description: 'P-BOL-ITA-43410 - Boleto Itaú' },
    { PaymentMethodCode: 'PIX', Description: 'PIX Bancário' },
    { PaymentMethodCode: 'CARTAO', Description: 'Cartão Corporativo' }
  ]);
  const [selectedPaymentGroup, setSelectedPaymentGroup] = useState<string>('-1');
  const [selectedPaymentMethod, setSelectedPaymentMethod] = useState<string>('P-TRF-ITA-43410');

  const filterAndRankUsages = (usageList: any[], rawQuery: string) => {
    const clean = (s: string) =>
      String(s || '')
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toUpperCase()
        .replace(/[._\-/]/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();

    const expandUsageSynonyms = (usageText: string) => {
      let expanded = clean(usageText);
      if (/\bCONS\b/.test(expanded)) expanded += ' CONSUMIDOR FINAL CONSUMO';
      if (/\bCOMP\b/.test(expanded)) expanded += ' COMPRA COMPRAS';
      if (/\bAQ\b/.test(expanded)) expanded += ' AQUISICAO COMPRA';
      if (/\b(UT|UTILZ|UTIL)\b/.test(expanded)) expanded += ' UTILIZACAO USO CONSUMO';
      if (/\bIND\b/.test(expanded)) expanded += ' INDUSTRIALIZACAO';
      if (/\bDEV\b/.test(expanded)) expanded += ' DEVOLUCAO';
      if (/\bSERV\b/.test(expanded)) expanded += ' SERVICO SERVICOS';
      if (/\b(IMOB|ATIVO)\b/.test(expanded)) expanded += ' IMOBILIZADO ATIVO FIXO';
      return expanded;
    };

    const qNorm = clean(rawQuery);
    if (!qNorm) return usageList;

    const rawTokens = qNorm.split(' ').filter(Boolean);
    const stopWords = new Set(['E', 'DE', 'DO', 'DA', 'PARA', 'P', 'COM', 'A', 'O']);
    const mainTokens = rawTokens.filter((t) => !stopWords.has(t));
    const tokens = mainTokens.length > 0 ? mainTokens : rawTokens;

    return usageList
      .filter((u: any) => {
        const idStr = String(u.ID ?? '').trim().toUpperCase();
        const rawUsageStr = String(u.Usage ?? '');
        const rawDescrStr = String(u.Descr ?? '');
        const expandedSearchable = `${idStr} ${expandUsageSynonyms(rawUsageStr)} ${expandUsageSynonyms(rawDescrStr)}`;
        if (idStr === qNorm || expandedSearchable.includes(qNorm)) return true;
        return tokens.every((tk) => expandedSearchable.includes(tk));
      })
      .sort((a: any, b: any) => {
        const aId = String(a.ID ?? '').trim().toUpperCase();
        const bId = String(b.ID ?? '').trim().toUpperCase();
        if (aId === qNorm && bId !== qNorm) return -1;
        if (bId === qNorm && aId !== qNorm) return 1;
        const aClean = clean(a.Usage);
        const bClean = clean(b.Usage);
        const aStarts = aClean.startsWith(qNorm) || aId.startsWith(qNorm);
        const bStarts = bClean.startsWith(qNorm) || bId.startsWith(qNorm);
        if (aStarts && !bStarts) return -1;
        if (!aStarts && bStarts) return 1;
        return Number(a.ID) - Number(b.ID);
      });
  };
  const [uDataPgto, setUDataPgto] = useState<string>(() => calculateUDataPgtoFromPymntGroup(''));
  const [buyersList, setBuyersList] = useState<any[]>([]);
  const [selectedBuyer, setSelectedBuyer] = useState<string>('-1');
  const [comments, setComments] = useState<string>('');

  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [isDraggingAttachments, setIsDraggingAttachments] = useState<boolean>(false);
  const [docDueDate, setDocDueDate] = useState<string>(new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]);
  const [isLoading, setIsLoading] = useState(false);
  const [isSearchingItems, setIsSearchingItems] = useState(false);
  const [isSavingDraft, setIsSavingDraft] = useState(false);
  const [isItemLookupOpen, setIsItemLookupOpen] = useState(false);
  const [lastAddedIdx, setLastAddedIdx] = useState<number | null>(null);
  const [isEmailModalOpen, setIsEmailModalOpen] = useState(false);
  const [createdDocEntry, setCreatedDocEntry] = useState<number | null>(null);

  // Hydrate when copying from Solicitação de Compra to Nova Cotação/Oferta de Compra (Item 15)
  useEffect(() => {
    if (!initialFromRequest) return;
    const reqLines = Array.isArray(initialFromRequest.DocumentLines) ? initialFromRequest.DocumentLines : [];
    if (reqLines.length > 0) {
      setOrderItems(
        reqLines.map((l: any, idx: number) => {
          const reqUnit = (l.MeasureUnit || l.UoM || l.UomCode || l.PurchaseUnit || "UN").trim();
          return {
            ItemCode: l.ItemCode,
            ItemName: l.ItemDescription || l.ItemName || l.ItemCode,
            ItemDescription: l.ItemDescription || l.ItemName || l.ItemCode,
            Quantity: Number(l.Quantity || 1),
            Price: Number(l.Price || l.UnitPrice || 0),
            MeasureUnit: reqUnit,
            UoMCode: reqUnit,
          CostingCode: l.CostingCode || 'BR',
          CostingCode2: l.CostingCode2 || 'MATRIZ',
          CostingCode3: l.CostingCode3 || 'OPER_OFF',
          CostingCode4: l.CostingCode4 || l.ProjectCode || 'BASE',
          ProjectCode: l.CostingCode4 || l.ProjectCode || 'BASE',
          Usage: l.Usage ? String(l.Usage) : undefined,
          BaseType: 1470000113,
          BaseEntry: initialFromRequest.DocEntry,
          BaseLine: l.LineNum !== undefined ? Number(l.LineNum) : idx
        };
      })
      );
    }
    if (initialFromRequest.BPL_IDAssignedToInvoice || initialFromRequest.BPLID) {
      setSelectedBPL(String(initialFromRequest.BPL_IDAssignedToInvoice || initialFromRequest.BPLID));
    }
    if (initialFromRequest.SalesPersonCode && Number(initialFromRequest.SalesPersonCode) !== -1) {
      setSelectedBuyer(String(initialFromRequest.SalesPersonCode));
    }
    const baseRef = `Baseado na Solicitação de Compra #${initialFromRequest.DocNum || initialFromRequest.DocEntry}`;
    setComments(initialFromRequest.Comments ? `${baseRef}. ${initialFromRequest.Comments}` : baseRef);
  }, [initialFromRequest]);

  // Hydrate when editing an existing Draft or Effective SAP Document
  useEffect(() => {
    if (!editingDoc) return;
    if (editingDoc.CardCode && !isRequest) {
      setSelectedSupplier({
        CardCode: editingDoc.CardCode,
        CardName: sanitizeDisplayRequester([editingDoc.CardName], editingDoc.RequesterEmail, editingDoc.CardCode),
        FederalTaxID: editingDoc.FederalTaxID || ''
      });
    }
    if (editingDoc.BPL_IDAssignedToInvoice || editingDoc.BPLID) {
      setSelectedBPL(String(editingDoc.BPL_IDAssignedToInvoice || editingDoc.BPLID));
    }
    const rawDue = editingDoc.DocDueDate || editingDoc.RequriedDate || editingDoc.RequiredDate;
    if (rawDue) {
      setDocDueDate(String(rawDue).split('T')[0]);
    }
    if (editingDoc.PaymentGroupCode !== undefined && editingDoc.PaymentGroupCode !== null) {
      setSelectedPaymentGroup(String(editingDoc.PaymentGroupCode));
    } else if (editingDoc.GroupNumber !== undefined && editingDoc.GroupNumber !== null) {
      setSelectedPaymentGroup(String(editingDoc.GroupNumber));
    }
    const rawPayMethod = editingDoc.PaymentMethod || editingDoc.PeyMethod || editingDoc.U_FormaPG;
    if (rawPayMethod) {
      setSelectedPaymentMethod(String(rawPayMethod));
    }
    if (editingDoc.U_DataPgto) {
      setUDataPgto(String(editingDoc.U_DataPgto).split('T')[0]);
    }
    if (editingDoc.SalesPersonCode !== undefined && editingDoc.SalesPersonCode !== null) {
      setSelectedBuyer(String(editingDoc.SalesPersonCode));
    }
    const rawUsage = editingDoc.MainUsage ?? editingDoc.TaxExtension?.MainUsage ?? editingDoc.DocumentLines?.[0]?.Usage;
    if (rawUsage !== undefined && rawUsage !== null && String(rawUsage).trim() !== '') {
      setSelectedUsage(String(rawUsage));
    }
    setComments(editingDoc.Comments || '');

    const docLines = Array.isArray(editingDoc.DocumentLines) ? editingDoc.DocumentLines : [];
    if (docLines.length > 0) {
      setOrderItems(
        docLines.map((l: any) => {
          const lineUnit = (l.MeasureUnit || l.UoM || l.UomCode || l.PurchaseUnit || 'UN').trim();
          return {
            LineNum: l.LineNum,
            ItemCode: l.ItemCode,
            ItemName: l.ItemDescription || l.ItemName || l.Dscription || l.ItemCode,
            ItemDescription: l.ItemDescription || l.ItemName || l.Dscription || l.ItemCode,
            Quantity: Number(l.Quantity || 1),
            Price: Number(l.Price ?? l.UnitPrice ?? 0),
            MeasureUnit: lineUnit,
            UoMCode: lineUnit,
            WarehouseCode: l.WarehouseCode || undefined,
            CostingCode: l.CostingCode || 'BR',
            CostingCode2: l.CostingCode2 || 'MATRIZ',
            CostingCode3: l.CostingCode3 || 'OPER_OFF',
            CostingCode4: l.CostingCode4 || l.ProjectCode || 'BASE',
            ProjectCode: l.CostingCode4 || l.ProjectCode || 'BASE',
            CostingCode5: l.CostingCode5 || undefined,
            Usage: l.Usage !== undefined && l.Usage !== null ? String(l.Usage) : undefined,
            ...(l.BaseType !== undefined && l.BaseType !== null && Number(l.BaseType) !== -1 && l.BaseEntry !== undefined && l.BaseEntry !== null && Number(l.BaseEntry) > 0 ? {
              BaseType: Number(l.BaseType),
              BaseEntry: Number(l.BaseEntry),
              BaseLine: l.BaseLine !== undefined && l.BaseLine !== null ? Number(l.BaseLine) : 0
            } : {})
          };
        })
      );
    }
  }, [editingDoc]);

  const handlePaymentGroupChange = (groupNumStr: string, termsSource: any[] = paymentTermsList) => {
    setSelectedPaymentGroup(groupNumStr);
    const matchTerm = termsSource.find((t: any) => String(t.GroupNumber ?? t.GroupNum) === String(groupNumStr));
    const pymntGroup = matchTerm ? (matchTerm.PaymentTermsGroupName ?? matchTerm.PymntGroup ?? '') : '';
    const calculatedDate = calculateUDataPgtoFromPymntGroup(pymntGroup);
    setUDataPgto(calculatedDate);
  };

  const handleSendEmail = (to: string, cc: string, subject: string, body: string) => {
    const mailtoUrl = `mailto:${to}?cc=${cc}&subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    window.location.href = mailtoUrl;
    setIsEmailModalOpen(false);
    // After sending, reset form
    setOrderItems([]);
    setSelectedSupplier(null);
    setSelectedFiles([]);
    setSelectedUsage('');
    setSelectedPaymentGroup('-1');
    setUDataPgto(calculateUDataPgtoFromPymntGroup(''));
    setSelectedBuyer('-1');
    setComments('');
  };

  useEffect(() => {
    fetchBusinessPlaces();
    fetchAccountingData();
  }, []);

  useEffect(() => {
    const trimmed = itemSearch.trim();
    if (!trimmed) {
      setItems([]);
      setIsSearchingItems(false);
      return;
    }
    if (trimmed.length < 2) return;
    const timer = setTimeout(() => {
      searchItems(trimmed);
    }, 350);
    return () => clearTimeout(timer);
  }, [itemSearch]);

  const fetchAccountingData = () => {
    sapService.getUsages().then((use) => setUsages(use || [])).catch((e) => console.error('Erro ao carregar utilizações:', e));
    sapService.getBuyers().then((buyers) => setBuyersList(buyers || [])).catch((e) => console.error('Erro ao carregar compradores:', e));
    sapService.getPaymentTerms().then((pTerms) => setPaymentTermsList(pTerms || [])).catch((e) => console.error('Erro ao carregar condições de pagamento:', e));
    sapService.getPaymentMethods().then((pMethods) => {
      if (Array.isArray(pMethods) && pMethods.length > 0) setPaymentMethodsList(pMethods);
    }).catch((e) => console.error('Erro ao carregar formas de pagamento:', e));
    sapService.getDimensions().then((dims) => setDimensions(dims || [])).catch((e) => console.error('Erro ao carregar dimensões:', e));
    sapService.getProjects().then((projs) => setProjects(projs || [])).catch((e) => console.error('Erro ao carregar projetos:', e));
    sapService.getDistributionRules().then((rules) => setDistRules(rules || [])).catch((e) => console.error('Erro ao carregar centros de custo:', e));
  };

  const fetchBusinessPlaces = async () => {
    try {
      const data = await sapService.getBusinessPlaces();
      setBusinessPlaces(data);
      // Set default filial if available
      const defaultBPL = data.find((b: any) => b.DefaultIndicator === 'tYES');
      if (defaultBPL) setSelectedBPL(defaultBPL.BPLID.toString());
      else if (data.length > 0) setSelectedBPL(data[0].BPLID.toString());
    } catch (error) {
      toast.error('Erro ao carregar filiais.');
    }
  };

  const searchSuppliers = async () => {
    try {
      const data = await sapService.getBusinessPartners(supplierSearch);
      setSuppliers(data);
    } catch (error) {
      toast.error('Erro ao buscar fornecedores.');
    }
  };

  const searchItems = async (queryOverride?: string) => {
    const queryStr = (queryOverride !== undefined ? queryOverride : itemSearch).trim();
    if (!queryStr) {
      setItems([]);
      setIsItemLookupOpen(true);
      return;
    }
    setIsSearchingItems(true);
    try {
      const rawData: any = await sapService.getItems(queryStr);
      const data = Array.isArray(rawData) ? rawData : (rawData?.value || []);
      setItems(data);
    } catch (error) {
      toast.error('Erro ao buscar itens.');
    } finally {
      setIsSearchingItems(false);
    }
  };

  const addItemToOrder = (item: any) => {
    let targetIdx = -1;
    const existingIdx = orderItems.findIndex(i => i.ItemCode === item.ItemCode);
    if (existingIdx !== -1) {
      setOrderItems(orderItems.map((i, idx) =>
        idx === existingIdx ? { ...i, Quantity: i.Quantity + 1 } : i
      ));
      setLastAddedIdx(existingIdx);
      targetIdx = existingIdx;
    } else {
      const defaultUnit = (
        item.PurchaseUnit ||
        item.BuyUnitMsr ||
        item.SalUnitMsr ||
        item.SalesUnit ||
        item.InventoryUOM ||
        item.MeasureUnit ||
        "UN"
      ).trim();
      const newItems = [
        ...orderItems,
        {
          ...item,
          Quantity: 1,
          Price: 0,
          MeasureUnit: defaultUnit || "UN",
          UoMCode: defaultUnit || "UN",
          CostingCode: 'BR',
          CostingCode2: 'MATRIZ',
          CostingCode3: 'OPER_OFF',
          CostingCode4: 'BASE',
          ProjectCode: 'BASE',
          Usage: selectedUsage || undefined
        }
      ];
      setOrderItems(newItems);
      setLastAddedIdx(newItems.length - 1);
      targetIdx = newItems.length - 1;
    }
    setItemSearch('');
    setItems([]);
    setIsItemLookupOpen(false);
    toast.success(`${item.ItemName} adicionado.`);

    // Focus the price input after some delay for the item to render
    setTimeout(() => {
      const idx = targetIdx;
      const input = document.querySelector(`input[data-item-idx="${idx}"][data-field="price"]`) as HTMLInputElement;
      if (input) {
        input.focus();
        input.select();
      } else {
        // Fallback to the last one if specific match fails
        const inputs = document.querySelectorAll('input[type="number"][data-field="price"]');
        if (inputs.length > 0) {
          const lastInput = inputs[inputs.length - 1] as HTMLInputElement;
          lastInput?.focus();
          lastInput?.select();
        }
      }
    }, 150);
  };

  const handleFormSubmit = async (asDraft = false) => {
    const isDraftMode = asDraft === true;
    if ((!selectedSupplier && !isRequest && !isDraftMode) || orderItems.length === 0 || !selectedBPL) {
      toast.error(isRequest ? 'Selecione uma filial e adicione itens.' : 'Selecione um fornecedor, uma filial e adicione itens.');
      return;
    }

    // Validation: Block if project or dimension 1 is missing (relaxed for draft mode with defaults)
    const missingAccounting = orderItems.some(item => !(item.ProjectCode || item.CostingCode4) || !item.CostingCode);
    if (missingAccounting && !isDraftMode) {
      toast.error('Todos os itens devem ter Projeto SAP e Dimensão 1 preenchidos no Detalhamento Contábil.');
      return;
    }

    setIsSavingDraft(isDraftMode);

    const firstLineUsage = orderItems.find(i => i.Usage && i.Usage !== 'none')?.Usage;
    const effectiveHeaderUsage = selectedUsage || (firstLineUsage ? String(firstLineUsage) : '');
    const parsedHeaderUsage = effectiveHeaderUsage ? parseInt(effectiveHeaderUsage, 10) : undefined;

    setIsLoading(true);
    try {
      let attachmentEntry = null;
      if (allowAttachments && selectedFiles.length > 0) {
        toast.info('Enviando anexos...');
        try {
          const attachResult = await sapService.uploadAttachments(selectedFiles);
          attachmentEntry = attachResult?.AbsoluteEntry || null;
        } catch (attachErr) {
          const errMsg = attachErr?.response?.data?.error?.message?.value || attachErr?.message || '';
          console.warn('Falha no upload de anexos para o SAP Attachments2:', errMsg);
          if (errMsg.includes('Attachments folder') || errMsg.includes('Pasta de anexos')) {
            toast.warning('Aviso SAP B1: A pasta de anexos do SAP não está acessível no servidor Service Layer. O documento será gerado e os anexos salvos no portal.', { duration: 6000 });
          } else {
            toast.warning(`Aviso no envio de anexos ao SAP: ${errMsg}. Prosseguindo com a gravação do documento.`, { duration: 5000 });
          }
        }
      }

      const parsedPaymentGroup = selectedPaymentGroup !== '' ? parseInt(selectedPaymentGroup, 10) : -1;
      const matchTerm = paymentTermsList.find((t: any) => Number(t.GroupNumber ?? t.GroupNum) === parsedPaymentGroup);
      const pymntGroupStr = matchTerm ? (matchTerm.PaymentTermsGroupName ?? matchTerm.PymntGroup ?? '') : '';
      const computedUDataPgto = uDataPgto || calculateUDataPgtoFromPymntGroup(pymntGroupStr);
      const parsedBuyerCode = selectedBuyer !== '' ? parseInt(selectedBuyer, 10) : -1;

      const orderData: any = {
        CardCode: selectedSupplier?.CardCode || '',
        DocDueDate: docDueDate,
        RequriedDate: docDueDate,
        PaymentGroupCode: !isNaN(parsedPaymentGroup) ? parsedPaymentGroup : -1,
        ...(selectedPaymentMethod ? { PaymentMethod: selectedPaymentMethod, U_FormaPG: selectedPaymentMethod } : {}),
        ...(!isRequest && !isQuotation ? { U_DataPgto: computedUDataPgto } : {}),
        SalesPersonCode: !isNaN(parsedBuyerCode) ? parsedBuyerCode : -1,
        ...(comments.trim() ? { Comments: comments.trim() } : {}),
        ...(parsedHeaderUsage ? {
          MainUsage: parsedHeaderUsage,
          TaxExtension: {
            MainUsage: parsedHeaderUsage
          }
        } : {}),
        DocumentLines: orderItems.map(i => {
          const lineProject = i.CostingCode4 || i.ProjectCode || 'BASE';
          const lineUsage = parsedHeaderUsage || (i.Usage && i.Usage !== 'none' ? parseInt(String(i.Usage), 10) : undefined);
          const lineUnit = (i.MeasureUnit || i.UoMCode || i.PurchaseUnit || "UN").trim();
          return {
            ItemCode: i.ItemCode,
            ItemDescription: i.ItemDescription || i.ItemName,
            Quantity: i.Quantity,
            Price: i.Price,
            MeasureUnit: lineUnit,
            UoMCode: lineUnit,
            RequiredDate: docDueDate,
            ShipDate: docDueDate,
            CostingCode: i.CostingCode || 'BR',
            CostingCode2: i.CostingCode2 || 'MATRIZ',
            CostingCode3: i.CostingCode3 || 'OPER_OFF',
            CostingCode4: lineProject,
            ProjectCode: lineProject,
            CostingCode5: i.CostingCode5 || undefined,
            Usage: lineUsage || undefined,
            ...(i.BaseType !== undefined && i.BaseType !== null && Number(i.BaseType) !== -1 && i.BaseEntry !== undefined && i.BaseEntry !== null && Number(i.BaseEntry) > 0 ? {
              BaseType: Number(i.BaseType),
              BaseEntry: Number(i.BaseEntry),
              BaseLine: i.BaseLine !== undefined && i.BaseLine !== null ? Number(i.BaseLine) : 0
            } : {})
          };
        })
      };

      if (attachmentEntry) {
        orderData.AttachmentEntry = attachmentEntry;
      }

      // Handle Branch Mapping based on document type (set both BPLID and BPL_IDAssignedToInvoice for Drafts & Direct documents)
      const parsedBpl = parseInt(selectedBPL, 10) || 1;
      orderData.BPLID = parsedBpl;
      orderData.BPL_IDAssignedToInvoice = parsedBpl;

      if (isEditing && onUpdate && editingDoc?.DocEntry) {
        const updateRes = await onUpdate(Number(editingDoc.DocEntry), orderData, isEditingDraft, userEmail);
        const cleanDocTitle = title.replace('Novo ', '').replace('Nova ', '').replace('Editar ', '');
        toast.success(
          isEditingDraft
            ? `Esboço ODRF #${editingDoc.DocEntry} (${cleanDocTitle}) atualizado com sucesso no SAP!`
            : `${cleanDocTitle} #${editingDoc.DocNum || editingDoc.DocEntry} atualizado(a) com sucesso no SAP!`,
          { duration: 7000 }
        );
        if (onSavedEdit) onSavedEdit(updateRes);
        return;
      }

      if (isDraftMode) {
        orderData._asDraft = true;
        orderData._standaloneDraft = true;
      }
      const response = await onSubmit(orderData, userEmail, isDraftMode);

      // Persist attachments in portal storage for the created document entry
      if (selectedFiles.length > 0 && response?.DocEntry) {
        try {
          const docTypeKey = isRequest ? 'purchase-request' : isQuotation ? 'quotation' : 'purchase-order';
          const storedKey = `sap_attachments_${docTypeKey}_${response.DocEntry}`;
          const filePromises = selectedFiles.map((file) => {
            return new Promise((resolve) => {
              const reader = new FileReader();
              reader.onload = (e) => {
                resolve({
                  name: file.name,
                  size: file.size,
                  type: file.type,
                  dataUrl: e.target?.result,
                  uploadedAt: new Date().toISOString()
                });
              };
              reader.onerror = () => resolve({
                name: file.name,
                size: file.size,
                type: file.type,
                uploadedAt: new Date().toISOString()
              });
              reader.readAsDataURL(file);
            });
          });
          Promise.all(filePromises).then((processedFiles) => {
            try {
              localStorage.setItem(storedKey, JSON.stringify({ files: processedFiles }));
            } catch {}
          }).catch(() => {});
        } catch {}
      }

      // Only show portal email prompt for Purchase Quotations
      const genDocNum = response?.DocNum || response?.draftDocNum;
      const genDocEntry = response?.DocEntry || response?.draftDocEntry;
      const isDraftCreated = Boolean(isDraftMode || response?._isDraft || response?.draftObjectType === '112' || response?.DocObjectCode);
      const cleanDocTitle = title.replace('Novo ', '').replace('Nova ', '');

      if (title === "Nova Cotação de Compra" && response?.DocEntry) {
        setCreatedDocEntry(response.DocEntry);
        setIsEmailModalOpen(true);
      } else {
        if (isDraftCreated) {
          if (!isDraftMode) {
            toast.warning(
              `Aviso de Aprovação: Este documento foi gravado como Esboço (ODRF #${genDocEntry || genDocNum}) pois entrou no processo de aprovação da empresa. Assim que aprovado pelas alçadas, você poderá efetivá-lo.`,
              { duration: 10000 }
            );
          } else {
            toast.success(`Esboço de ${cleanDocTitle} Nº ${genDocEntry || genDocNum} gravado com sucesso no SAP!`, { duration: 8000 });
          }
        } else {
          toast.success(`${cleanDocTitle} Nº ${genDocNum || genDocEntry} gerado(a) com sucesso no SAP!`, { duration: 8000 });
        }
        setOrderItems([]);
        setSelectedSupplier(null);
        setSelectedFiles([]);
        setSelectedUsage('');
        setSelectedPaymentGroup('-1');
        setUDataPgto(calculateUDataPgtoFromPymntGroup(''));
        setSelectedBuyer('-1');
        setComments('');
      }
    } catch (error: any) {
      toast.error(error.response?.data?.error?.message?.value || 'Erro ao processar operação.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -20 }}
      className="space-y-10 max-w-6xl mx-auto"
    >
      <EmailQuotationModal
        isOpen={isEmailModalOpen}
        onClose={() => {
          setIsEmailModalOpen(false);
          const cleanDocTitle = title.replace('Novo ', '').replace('Nova ', '');
          toast.success(`${cleanDocTitle} Nº ${createdDocEntry} gerada com sucesso!`, { duration: 8000 });
          setOrderItems([]);
          setSelectedSupplier(null);
          setSelectedFiles([]);
          setSelectedUsage('');
          setSelectedPaymentGroup('-1');
          setUDataPgto(calculateUDataPgtoFromPymntGroup(''));
          setSelectedBuyer('-1');
          setComments('');
        }}
        onConfirm={handleSendEmail}
        defaultTo={selectedSupplier?.EmailAddress || ''}
        defaultCC={userEmail || ''}
        docEntry={createdDocEntry || 0}
        portalUrl={`${window.location.origin}${window.location.pathname}?portal=quotation&id=${createdDocEntry}`}
      />
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tighter text-evo-dark uppercase">
            {isEditing
              ? (isEditingDraft
                  ? `Editar Esboço #${editingDoc.DocEntry} — ${title.replace('Novo ', '').replace('Nova ', '')}`
                  : `Editar ${title.replace('Novo ', '').replace('Nova ', '')} #${editingDoc.DocNum || editingDoc.DocEntry}`)
              : title}
          </h1>
          <div className="h-1 w-12 bg-evo-teal rounded-full my-2" />
          <p className="text-xs font-bold uppercase tracking-widest text-evo-dark/40">
            {isEditing
              ? (isEditingDraft
                  ? 'Edição de Esboço ODRF (112) via SAP Service Layer'
                  : 'Edição de Documento Efetivo via SAP Service Layer')
              : 'Portal de Operações SAP Business One'}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          {isEditing ? (
            <>
              <Button
                type="button"
                variant="outline"
                onClick={() => onCancelEdit?.()}
                disabled={isLoading}
                className="h-11 px-5 rounded-none border-2 border-slate-300 hover:border-evo-dark hover:bg-slate-100 text-slate-800 font-black text-xs uppercase tracking-widest flex items-center gap-2 shadow-sm transition-all"
              >
                <X className="w-4 h-4" />
                Cancelar Edição
              </Button>
              <Button
                type="button"
                onClick={() => handleFormSubmit(isEditingDraft)}
                disabled={isLoading}
                className="evo-button-primary shadow-xl h-11 px-8 rounded-none font-black text-xs uppercase tracking-widest flex items-center gap-2"
              >
                <CheckCircle2 className="w-4 h-4" />
                {isLoading ? 'Salvando Alterações...' : 'Salvar Alterações'}
              </Button>
            </>
          ) : (
            <>
              <Button
                type="button"
                variant="outline"
                onClick={() => handleFormSubmit(true)}
                disabled={isLoading}
                className="h-11 px-5 rounded-none border-2 border-slate-300 hover:border-evo-dark hover:bg-slate-100 text-slate-800 font-black text-xs uppercase tracking-widest flex items-center gap-2 shadow-sm transition-all"
                title="Gravar como Esboço no SAP (ODRF) independente do processo de aprovação"
              >
                <FileText className="w-4 h-4 text-amber-600" />
                {isLoading && isSavingDraft ? 'Salvando...' : 'Gravar como Esboço'}
              </Button>
              <Button
                type="button"
                onClick={() => handleFormSubmit(false)}
                disabled={isLoading}
                className="evo-button-primary shadow-xl h-11 px-8 rounded-none font-black text-xs uppercase tracking-widest flex items-center gap-2"
              >
                {isLoading && !isSavingDraft ? 'Efetivando...' : 'Efetivar Registro'}
              </Button>
            </>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
        {/* Main Form Area */}
        <div className="lg:col-span-8 space-y-10">
          {/* Copied From Purchase Request Banner (Item 15) */}
          {initialFromRequest && (
            <div className="p-4 bg-[#f0f9ff] border-l-4 border-[#0ea5e9] flex items-center justify-between shadow-sm">
              <div>
                <p className="text-xs font-black uppercase tracking-wider text-[#0f172a]">
                  Oferta de Compra Copiada da Solicitação #{initialFromRequest.DocNum || initialFromRequest.DocEntry}
                </p>
                <p className="text-[11px] font-medium text-slate-600 mt-0.5">
                  Os itens e centros de custo foram importados automaticamente. Selecione o Fornecedor ao lado para efetivar a Oferta vinculada.
                </p>
              </div>
              {onClearInitialRequest && (
                <Button variant="ghost" size="sm" onClick={onClearInitialRequest} className="text-xs font-bold text-slate-500 hover:text-rose-600">
                  Desvincular
                </Button>
              )}
            </div>
          )}

          {/* Header Data Section */}
          <section className="space-y-4">
            <h2 className="text-[10px] font-black uppercase tracking-[0.3em] text-evo-teal">Informações de Cabeçalho</h2>
            <Card className="evo-card border-none">
              <CardContent className="pt-8 pb-8 px-8">
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {/* Item 7: Active OBPL Branches with Full Name */}
                  <div className="space-y-2 md:col-span-2 lg:col-span-2">
                    <Label className="text-[10px] font-bold uppercase tracking-widest text-evo-dark/60 ml-1">Filial Responsável (OBPL Ativas)</Label>
                    <Select value={selectedBPL} onValueChange={setSelectedBPL}>
                      <SelectTrigger className="w-full h-11 rounded-none border-evo-bg bg-evo-bg/30 text-xs font-bold text-evo-dark">
                        <SelectValue placeholder="Selecione a filial ativa">
                          {(() => {
                            const bpl = businessPlaces.find(b => String(b.BPLID) === selectedBPL);
                            if (!bpl) return "Selecione a filial ativa";
                            return `${bpl.BPLID} - ${bpl.BPLName}${bpl.FederalTaxID ? ` (${bpl.FederalTaxID})` : ''}`;
                          })()}
                        </SelectValue>
                      </SelectTrigger>
                      <SelectContent className="rounded-none border-evo-bg min-w-[380px] max-w-[560px]">
                        {businessPlaces.map((bpl) => (
                          <SelectItem key={bpl.BPLID} value={String(bpl.BPLID)} className="text-[11px] uppercase font-black tracking-tight py-2.5 whitespace-normal">
                            <span className="text-evo-teal mr-1.5">[{bpl.BPLID}]</span> {bpl.BPLName}
                            {bpl.FederalTaxID ? <span className="text-[10px] font-mono text-slate-500 ml-2">({bpl.FederalTaxID})</span> : null}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  {/* Items 2, 12, 14: Dynamic Date Label per Document Type */}
                  <div className="space-y-2">
                    <Label className="text-[10px] font-bold uppercase tracking-widest text-evo-dark/60 ml-1">
                      {isRequest ? 'Compra Necessária' : isQuotation ? 'Data de Entrega Prevista' : 'Data de Entrega'}
                    </Label>
                    <Input
                      type="date"
                      className="h-11 rounded-none border-evo-bg bg-evo-bg/30 text-xs font-bold"
                      value={docDueDate}
                      onChange={(e) => setDocDueDate(e.target.value)}
                    />
                  </div>

                  {/* Item 6: Dynamic Type-Ahead Search for Utilização (Nat. da Operação) */}
                  <div className="space-y-2 relative">
                    <Label className="text-[10px] font-bold uppercase tracking-widest text-evo-dark/60 ml-1">
                      Nat. da Operação / Utilização (Digite p/ buscar)
                    </Label>
                    <div className="relative">
                      <Search className="w-3.5 h-3.5 text-evo-dark/40 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <Input
                        type="text"
                        placeholder="Digite ex: uso e consumo, serviço..."
                        className="h-11 pl-9 pr-8 rounded-none border-evo-bg bg-evo-bg/30 text-xs font-bold text-evo-dark"
                        value={
                          showHeaderUsageDropdown
                            ? headerUsageQuery
                            : (() => {
                                if (!selectedUsage || selectedUsage === 'none') return headerUsageQuery;
                                const matchUsage = usages.find((u: any) => String(u.ID) === String(selectedUsage));
                                return matchUsage ? `[${matchUsage.ID}] ${matchUsage.Usage}` : `Utilização ${selectedUsage}`;
                              })()
                        }
                        onFocus={() => {
                          setHeaderUsageQuery('');
                          setShowHeaderUsageDropdown(true);
                        }}
                        onBlur={() => {
                          setTimeout(() => setShowHeaderUsageDropdown(false), 200);
                        }}
                        onChange={(e) => {
                          setHeaderUsageQuery(e.target.value);
                          setShowHeaderUsageDropdown(true);
                        }}
                      />
                      {(selectedUsage || headerUsageQuery) && (
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedUsage('');
                            setHeaderUsageQuery('');
                            setOrderItems(prev => prev.map(it => ({ ...it, Usage: undefined })));
                          }}
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 text-evo-dark/40 hover:text-rose-600"
                          title="Limpar utilização"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      )}
                      {showHeaderUsageDropdown && (() => {
                        const matchedUsages = filterAndRankUsages(usages, headerUsageQuery);
                        return (
                          <div className="absolute left-0 right-0 top-full mt-1 z-50 bg-white border border-evo-bg shadow-2xl max-h-72 overflow-y-auto divide-y divide-evo-bg">
                            <div className="px-3 py-1.5 bg-slate-50 text-[9px] font-black uppercase tracking-wider text-slate-500 sticky top-0 z-10 border-b border-evo-bg flex justify-between items-center">
                              <span>Utilizações SAP (OUSG)</span>
                              <span className="text-evo-teal">{matchedUsages.length} de {usages.length}</span>
                            </div>
                            {matchedUsages.length === 0 ? (
                              <div className="px-3.5 py-4 text-[11px] font-bold text-slate-400 text-center uppercase">
                                Nenhuma utilização localizada para "{headerUsageQuery}"
                              </div>
                            ) : (
                              matchedUsages.map((u: any) => (
                                <button
                                  key={u.ID}
                                  type="button"
                                  onMouseDown={(e) => {
                                    e.preventDefault();
                                    const usageVal = String(u.ID);
                                    setSelectedUsage(usageVal);
                                    setHeaderUsageQuery(`[${u.ID}] ${u.Usage}`);
                                    setShowHeaderUsageDropdown(false);
                                    setOrderItems(prev => prev.map(it => ({ ...it, Usage: usageVal })));
                                  }}
                                  className="w-full text-left px-3.5 py-2.5 hover:bg-evo-teal/10 text-[11px] font-bold uppercase tracking-tight flex items-center gap-2"
                                >
                                  <span className="text-evo-teal font-black shrink-0">[{u.ID}]</span>
                                  <span className="text-evo-dark whitespace-normal leading-tight">{u.Usage}</span>
                                </button>
                              ))
                            )}
                          </div>
                        );
                      })()}
                    </div>
                  </div>

                  {/* Condição de Pagamento (Shown for Order & Quotation; hidden for Solicitação) */}
                  {!isRequest && (
                    <div className="space-y-2">
                      <Label className="text-[10px] font-bold uppercase tracking-widest text-evo-dark/60 ml-1">Condição de Pagamento (OCTG)</Label>
                      <Select
                        value={selectedPaymentGroup || '-1'}
                        onValueChange={(val) => handlePaymentGroupChange(val)}
                      >
                        <SelectTrigger className="w-full h-11 rounded-none border-evo-bg bg-evo-bg/30 text-xs font-bold text-evo-dark">
                          <SelectValue placeholder="Selecione a condição">
                            {(() => {
                              const match = paymentTermsList.find((t: any) => String(t.GroupNumber ?? t.GroupNum) === String(selectedPaymentGroup));
                              return match ? `${match.PaymentTermsGroupName ?? match.PymntGroup}` : (selectedPaymentGroup === '-1' ? '--- (À Vista / Padrão)' : `Condição ${selectedPaymentGroup}`);
                            })()}
                          </SelectValue>
                        </SelectTrigger>
                        <SelectContent className="rounded-none border-evo-bg min-w-[300px] max-h-72">
                          <SelectItem value="-1" className="text-[10px] uppercase font-black tracking-tight py-2.5">
                            --- (À Vista / Padrão)
                          </SelectItem>
                          {paymentTermsList.map((pt: any) => (
                            <SelectItem key={pt.GroupNumber} value={String(pt.GroupNumber)} className="text-[10px] uppercase font-black tracking-tight py-2.5">
                              <span className="text-evo-teal font-black mr-1.5">[{pt.GroupNumber}]</span> {pt.PaymentTermsGroupName}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  )}

                  {/* Item 14: Forma de Pagamento (Shown in Cotação/Oferta and Pedido) */}
                  {!isRequest && (
                    <div className="space-y-2">
                      <Label className="text-[10px] font-bold uppercase tracking-widest text-evo-dark/60 ml-1">Forma de Pagamento</Label>
                      <Select value={selectedPaymentMethod} onValueChange={setSelectedPaymentMethod}>
                        <SelectTrigger className="w-full h-11 rounded-none border-evo-bg bg-evo-bg/30 text-xs font-bold text-evo-dark">
                          <SelectValue placeholder="Selecione a forma de pagamento">
                            {(() => {
                              const matchPm = paymentMethodsList.find((pm: any) => pm.PaymentMethodCode === selectedPaymentMethod);
                              return matchPm ? matchPm.Description : selectedPaymentMethod;
                            })()}
                          </SelectValue>
                        </SelectTrigger>
                        <SelectContent className="rounded-none border-evo-bg min-w-[300px] max-h-72">
                          {paymentMethodsList.map((pm: any) => (
                            <SelectItem key={pm.PaymentMethodCode} value={pm.PaymentMethodCode} className="text-[10px] uppercase font-black py-2.5">
                              {pm.Description}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  )}

                  {/* Items 12 & 14: Data Prevista de Pagamento removed from Solicitação & Cotação; kept only on Pedido */}
                  {!isRequest && !isQuotation && (
                    <div className="space-y-2">
                      <Label className="text-[10px] font-bold uppercase tracking-widest text-evo-dark/60 ml-1">Data Prev. Pgto. (U_DataPgto)</Label>
                      <Input
                        type="date"
                        className="h-11 rounded-none border-evo-bg bg-evo-bg/30 text-xs font-bold"
                        value={uDataPgto}
                        onChange={(e) => setUDataPgto(e.target.value)}
                      />
                    </div>
                  )}

                  {/* Item 8: Comprador with Email & Phone from SAP B1 */}
                  <div className="space-y-2">
                    <Label className="text-[10px] font-bold uppercase tracking-widest text-evo-dark/60 ml-1">Comprador(a) (SAP B1)</Label>
                    <Select
                      value={selectedBuyer || '-1'}
                      onValueChange={(val) => setSelectedBuyer(val)}
                    >
                      <SelectTrigger className="w-full h-11 rounded-none border-evo-bg bg-evo-bg/30 text-xs font-bold text-evo-dark">
                        <SelectValue placeholder="Selecione o comprador">
                          {(() => {
                            const match = buyersList.find((b: any) => String(b.SalesEmployeeCode ?? b.code) === String(selectedBuyer));
                            const bName = match ? (match.SalesEmployeeName || match.name) : '';
                            return bName ? bName : (selectedBuyer === '-1' ? '-Nenhum vendedor / comprador-' : `Comprador ${selectedBuyer}`);
                          })()}
                        </SelectValue>
                      </SelectTrigger>
                      <SelectContent className="rounded-none border-evo-bg min-w-[320px] max-h-72">
                        <SelectItem value="-1" className="text-[10px] uppercase font-black tracking-tight py-2.5">
                          -Nenhum vendedor / comprador-
                        </SelectItem>
                        {buyersList.map((buyer: any) => {
                          const bCode = buyer.SalesEmployeeCode ?? buyer.code;
                          const bName = buyer.SalesEmployeeName || buyer.name || `Comprador #${bCode}`;
                          const bEmail = buyer.Email || buyer.contactEmail || '';
                          const bPhone = buyer.Phone || buyer.Telephone || buyer.Mobile || buyer.contactPhone || '';
                          return (
                            <SelectItem key={bCode} value={String(bCode)} className="text-[10px] uppercase font-black tracking-tight py-2.5">
                              <div>
                                <div>{bName}</div>
                                {(bEmail || bPhone) && (
                                  <div className="text-[9px] font-semibold text-slate-500 lowercase">
                                    {bEmail} {bPhone ? `• Tel: ${bPhone}` : ''}
                                  </div>
                                )}
                              </div>
                            </SelectItem>
                          );
                        })}
                      </SelectContent>
                    </Select>
                    {(() => {
                      const activeBuyer = buyersList.find((b: any) => String(b.SalesEmployeeCode ?? b.code) === String(selectedBuyer));
                      if (!activeBuyer) return null;
                      return (
                        <div className="p-2 bg-slate-50 border border-slate-200 text-[10px] font-bold text-slate-700 space-y-0.5">
                          <div><span className="text-slate-400 uppercase">E-mail SAP:</span> <span className="text-evo-teal">{activeBuyer.Email || 'Não informado no SAP'}</span></div>
                          <div><span className="text-slate-400 uppercase">Tel SAP:</span> <span>{activeBuyer.Phone || activeBuyer.Telephone || activeBuyer.Mobile || 'Não informado no SAP'}</span></div>
                        </div>
                      );
                    })()}
                  </div>
                  <div className="space-y-2 md:col-span-2 lg:col-span-3">
                    <Label className="text-[10px] font-bold uppercase tracking-widest text-evo-dark/60 ml-1">Observações</Label>
                    <textarea
                      rows={3}
                      placeholder="Ex: REQ 2213 - Itens manutenção Eddy Current. QT-52547 WO 3805..."
                      className="w-full rounded-none border border-evo-bg bg-evo-bg/30 p-3 text-xs font-bold text-evo-dark placeholder:text-evo-dark/30 focus:outline-none focus:border-evo-teal transition-colors resize-y"
                      value={comments}
                      onChange={(e) => setComments(e.target.value)}
                    />
                  </div>
                </div>
              </CardContent>
            </Card>
          </section>

          {/* Items Section */}
          <section className="space-y-4">
            <h2 className="text-[10px] font-black uppercase tracking-[0.3em] text-evo-teal">Itens e Serviços</h2>
            <Card className="evo-card border-none">
              <CardContent className="pt-8 pb-8 px-8 space-y-8">
                <div className="relative">
                  <div className="flex gap-4">
                    <div className="relative flex-1">
                      <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-evo-dark/30 w-4 h-4" />
                      <Input
                        placeholder="DIGITE CÓDIGO OU DESCRIÇÃO DO ITEM PARA BUSCAR..."
                        className="pl-10 pr-8 h-11 rounded-none border-evo-bg bg-evo-bg/30 text-[10px] font-bold uppercase tracking-widest placeholder:text-evo-dark/20"
                        value={itemSearch}
                        onChange={(e) => setItemSearch(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            searchItems();
                          } else if (e.key === 'Escape') {
                            setItemSearch('');
                            setItems([]);
                          }
                        }}
                      />
                      {itemSearch && (
                        <button
                          type="button"
                          onClick={() => {
                            setItemSearch('');
                            setItems([]);
                          }}
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 text-evo-dark/30 hover:text-evo-dark"
                          title="Limpar busca"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                    <Button
                      onClick={() => setIsItemLookupOpen(true)}
                      disabled={isSearchingItems}
                      variant="outline"
                      className="h-11 rounded-none px-6 font-bold border-evo-bg uppercase text-[10px] tracking-widest hover:bg-evo-bg transition-all flex items-center gap-2"
                    >
                      <Search className="w-3.5 h-3.5" />
                      Buscar no Catálogo
                    </Button>
                  </div>

                  {itemSearch.trim().length > 0 && (
                    <div className="absolute left-0 right-0 top-full mt-2 z-50 bg-white border border-evo-bg border-t-4 border-t-evo-teal shadow-2xl">
                      <div className="flex items-center justify-between px-4 py-2.5 bg-evo-bg/30 border-b border-evo-bg">
                        <span className="text-[9px] font-black uppercase tracking-widest text-evo-dark/60">
                          {isSearchingItems ? 'Pesquisando no SAP...' : `${items.length} Item(ns) Encontrado(s)`}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            setItemSearch('');
                            setItems([]);
                          }}
                          className="text-evo-dark/40 hover:text-evo-dark p-0.5"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <div className="max-h-80 overflow-y-auto divide-y divide-evo-bg">
                        {isSearchingItems && items.length === 0 ? (
                          <div className="p-8 text-center text-[10px] font-bold text-evo-dark/40 uppercase tracking-widest flex items-center justify-center gap-2">
                            <Loader2 className="w-4 h-4 animate-spin text-evo-teal" />
                            Pesquisando itens no SAP...
                          </div>
                        ) : items.length === 0 ? (
                          <div className="p-8 text-center text-[10px] font-bold text-evo-dark/30 uppercase tracking-widest">
                            {itemSearch.trim().length < 2 ? 'Digite ao menos 2 caracteres...' : 'Nenhum item encontrado para este termo'}
                          </div>
                        ) : (
                          items.map(item => (
                            <button
                              key={item.ItemCode}
                              type="button"
                              title={item.ItemName}
                              className="w-full text-left p-3.5 bg-white hover:bg-evo-teal/5 transition-all flex justify-between items-start gap-3 group border-l-2 border-transparent hover:border-evo-teal cursor-pointer"
                              onClick={() => addItemToOrder(item)}
                            >
                              <div className="flex flex-col sm:flex-row sm:justify-between sm:items-start gap-2 w-full">
                                <span className="font-black text-xs text-evo-teal shrink-0">{item.ItemCode}</span>
                                <span className="text-[11px] font-bold text-evo-dark uppercase whitespace-normal break-words leading-snug sm:text-right flex-1">{item.ItemName}</span>
                              </div>
                              <Plus className="w-3.5 h-3.5 shrink-0 mt-0.5 text-evo-dark/20 group-hover:text-evo-teal transition-colors" />
                            </button>
                          ))
                        )}
                      </div>
                    </div>
                  )}
                </div>

                <LookupDialog
                  isOpen={isItemLookupOpen}
                  onClose={() => setIsItemLookupOpen(false)}
                  title="Pesquisar Item no SAP"
                  placeholder="Digite o código ou descrição do item..."
                  onSelect={(item: any) => addItemToOrder(item)}
                  searchFn={sapService.getItems}
                  renderItem={(item: any) => (
                    <div className="flex flex-col sm:flex-row sm:justify-between sm:items-start gap-2 w-full">
                      <span className="font-black text-xs text-evo-teal shrink-0">{item.ItemCode}</span>
                      <span className="text-[11px] font-bold text-evo-dark uppercase whitespace-normal break-words leading-snug sm:text-right">{item.ItemName}</span>
                    </div>
                  )}
                />

                <Table>
                  <TableHeader>
                    <TableRow className="border-evo-bg hover:bg-transparent">
                      <TableHead className="text-[9px] font-black uppercase tracking-[0.2em] text-evo-dark/40 px-2">Descrição</TableHead>
                      <TableHead className="text-[9px] font-black uppercase tracking-[0.2em] text-evo-dark/40 px-2 w-24">Quantidade</TableHead>
                      <TableHead className="text-[9px] font-black uppercase tracking-[0.2em] text-evo-dark/40 px-2 w-28 text-center">Unidade</TableHead>
                      <TableHead className="text-[9px] font-black uppercase tracking-[0.2em] text-evo-dark/40 px-2 w-32 text-right">Preço Unit.</TableHead>
                      <TableHead className="text-[9px] font-black uppercase tracking-[0.2em] text-evo-dark/40 px-2 w-16 text-center">Config.</TableHead>
                      <TableHead className="w-10 px-2"></TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {orderItems.map((item, idx) => (
                      <TableRow key={idx} className="border-evo-bg hover:bg-evo-bg/5 transition-colors group">
                        <TableCell className="px-2 py-4 max-w-md">
                          <p className="text-[11px] font-black uppercase tracking-tight text-evo-dark whitespace-normal break-words leading-snug">{item.ItemName || item.ItemDescription}</p>
                          <p className="text-[9px] font-bold text-evo-teal/60 tracking-widest mt-0.5">{item.ItemCode}</p>
                        </TableCell>
                        <TableCell className="px-2 py-4">
                          <Input
                            type="number"
                            className="h-9 rounded-none border-evo-bg bg-white text-xs font-bold text-center"
                            value={item.Quantity}
                            onChange={(e) => {
                              const val = parseInt(e.target.value) || 0;
                              setOrderItems(orderItems.map((it, i) => i === idx ? { ...it, Quantity: val } : it));
                            }}
                          />
                        </TableCell>
                        <TableCell className="px-2 py-4">
                          <div className="flex items-center">
                            {item._isCustomUnit ? (
                              <div className="flex items-center gap-1 w-full">
                                <Input
                                  type="text"
                                  className="h-9 w-20 rounded-none border-evo-bg bg-white text-xs font-bold text-center uppercase px-1"
                                  placeholder="UN"
                                  maxLength={10}
                                  value={item.MeasureUnit || ""}
                                  onChange={(e) => {
                                    const val = e.target.value.toUpperCase();
                                    setOrderItems(orderItems.map((it, i) => i === idx ? { ...it, MeasureUnit: val, UoMCode: val } : it));
                                  }}
                                  autoFocus
                                />
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="icon"
                                  title="Voltar para lista de unidades"
                                  className="h-9 w-6 px-0 text-slate-400 hover:text-evo-teal text-[10px]"
                                  onClick={() => {
                                    setOrderItems(orderItems.map((it, i) => i === idx ? { ...it, _isCustomUnit: false } : it));
                                  }}
                                >
                                  ✕
                                </Button>
                              </div>
                            ) : (
                              <select
                                className="h-9 w-28 rounded-none border border-evo-bg bg-white text-xs font-bold text-center text-evo-dark cursor-pointer focus:outline-none focus:ring-1 focus:ring-evo-teal uppercase transition-colors"
                                value={
                                  STANDARD_UOM_OPTIONS.some(o => o.code === (item.MeasureUnit || "UN").toUpperCase())
                                    ? (item.MeasureUnit || "UN").toUpperCase()
                                    : (item.MeasureUnit ? item.MeasureUnit.toUpperCase() : "UN")
                                }
                                onChange={(e) => {
                                  const val = e.target.value;
                                  if (val === "__CUSTOM__") {
                                    setOrderItems(orderItems.map((it, i) => i === idx ? { ...it, _isCustomUnit: true } : it));
                                  } else {
                                    setOrderItems(orderItems.map((it, i) => i === idx ? { ...it, MeasureUnit: val, UoMCode: val, _isCustomUnit: false } : it));
                                  }
                                }}
                              >
                                {item.MeasureUnit && !STANDARD_UOM_OPTIONS.some(o => o.code === item.MeasureUnit.toUpperCase()) && (
                                  <option value={item.MeasureUnit.toUpperCase()} className="font-bold text-evo-teal bg-white">
                                    {item.MeasureUnit.toUpperCase()} (Padrão SAP)
                                  </option>
                                )}
                                {STANDARD_UOM_OPTIONS.map((uom) => (
                                  <option key={uom.code} value={uom.code} className="bg-white text-slate-900 font-bold">
                                    {uom.code} - {uom.label.split(" - ")[1]}
                                  </option>
                                ))}
                                <option value="__CUSTOM__" className="bg-slate-100 text-evo-teal font-black">
                                  ✏️ Outra unidade...
                                </option>
                              </select>
                            )}
                          </div>
                        </TableCell>
                        <TableCell className="px-2 py-4">
                          <div className="flex items-center justify-end gap-1.5">
                            <span className="text-[9px] font-black text-evo-dark/30">R$</span>
                            <Input
                              type="number"
                              step="0.01"
                              data-item-idx={idx}
                              data-field="price"
                              className="h-9 w-24 rounded-none border-evo-bg bg-white text-xs font-bold text-right"
                              value={item.Price}
                              onChange={(e) => {
                                const val = parseFloat(e.target.value) || 0;
                                setOrderItems(orderItems.map((it, i) => i === idx ? { ...it, Price: val } : it));
                              }}
                            />
                          </div>
                        </TableCell>
                        <TableCell className="px-2 py-4 text-center">
                          <Dialog>
                            <DialogTrigger render={
                              <Button variant="ghost" size="icon" className="h-8 w-8 hover:bg-evo-teal/10 hover:text-evo-teal transition-all">
                                <Settings className={`w-4 h-4 ${(item.CostingCode || item.CostingCode2 || item.CostingCode3 || item.CostingCode4 || item.CostingCode5 || item.ProjectCode || item.Usage) ? 'text-evo-teal fill-evo-teal/10' : 'text-evo-dark/20'}`} />
                              </Button>
                            } />
                            <DialogContent className="max-w-4xl rounded-none max-h-[95vh] overflow-y-auto border-none p-0 flex flex-col">
                              <div className="bg-white flex-1 flex flex-col">
                                <DialogHeader className="p-6 pb-0 space-y-0">
                                  <div className="flex items-center justify-between border-b border-evo-bg pb-4">
                                    <div className="space-y-0.5">
                                      <DialogTitle className="uppercase tracking-tighter font-black text-xl text-evo-dark text-left leading-none">Detalhamento Contábil</DialogTitle>
                                      <CardDescription className="text-[9px] uppercase tracking-[0.2em] font-bold text-evo-teal text-left">Rateio e Projetos</CardDescription>
                                    </div>
                                    <DialogClose render={
                                      <Button variant="ghost" size="icon" className="h-8 w-8 border border-evo-bg rounded-none hover:bg-evo-bg transition-all">
                                        <X className="w-4 h-4" />
                                      </Button>
                                    } />
                                  </div>
                                  <div className="mt-4 p-3 bg-evo-bg/20 border-l-4 border-evo-teal flex items-start gap-3">
                                    <div className="bg-evo-teal text-white text-[8px] font-black px-1.5 py-0.5 uppercase shrink-0 mt-0.5">ITEM</div>
                                    <div className="flex-1 min-w-0">
                                      <p className="text-xs font-black uppercase text-evo-dark tracking-tight whitespace-normal break-words leading-snug">{item.ItemName}</p>
                                      <p className="text-[9px] font-bold text-evo-teal tracking-widest mt-0.5">{item.ItemCode}</p>
                                    </div>
                                  </div>
                                </DialogHeader>

                                <div className="p-6">
                                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                                    {/* Item 17: Dimensions 1, 2, 3 with SAP Desktop Labels (País, Empresa, Departamento) */}
                                    {[
                                      { code: 1, sapLabel: 'País', field: 'CostingCode', sub: 'CostingCode' },
                                      { code: 2, sapLabel: 'Empresa', field: 'CostingCode2', sub: 'CostingCode2' },
                                      { code: 3, sapLabel: 'Departamento', field: 'CostingCode3', sub: 'CostingCode3' }
                                    ].map((dimMeta) => (
                                      <div key={dimMeta.code} className="group space-y-3 bg-white p-5 border border-evo-bg shadow-sm transition-all hover:border-evo-teal/50 hover:shadow-md">
                                        <div className="flex items-center justify-between border-b border-evo-bg pb-2 mb-2">
                                          <Label className="text-[11px] font-black uppercase tracking-[0.15em] text-evo-teal text-left">
                                            {dimMeta.sapLabel}
                                          </Label>
                                          <div className="text-[9px] font-bold text-evo-dark/30">{dimMeta.sub}</div>
                                        </div>
                                        <Select
                                          value={item[dimMeta.field] || 'none'}
                                          onValueChange={(val) => {
                                            const cleanVal = val === 'none' ? undefined : val;
                                            setOrderItems(orderItems.map((it, i) => i === idx ? {
                                              ...it,
                                              [dimMeta.field]: cleanVal
                                            } : it));
                                          }}
                                        >
                                          <SelectTrigger className="w-full h-11 rounded-none border-evo-bg bg-evo-bg/10 text-[10px] font-black uppercase tracking-tight shadow-none group-hover:bg-white transition-colors">
                                            <SelectValue placeholder={dimMeta.sapLabel} />
                                          </SelectTrigger>
                                          <SelectContent className="rounded-none min-w-[320px] border-evo-bg shadow-xl">
                                            <SelectItem value="none" className="text-[10px] font-bold uppercase tracking-widest text-evo-dark/40 py-3">Nenhum Selecionado</SelectItem>
                                            {distRules
                                              .filter((r: any) => Number(r.InWhichDimension) === dimMeta.code)
                                              .map((rule: any) => (
                                                <SelectItem key={rule.FactorCode} value={rule.FactorCode} className="text-[11px] uppercase font-bold tracking-wider py-3 border-b border-gray-50 last:border-0 hover:bg-evo-teal/5">
                                                  <span className="text-evo-teal font-black mr-2">{rule.FactorCode}</span> {rule.FactorDescription}
                                                </SelectItem>
                                              ))
                                            }
                                          </SelectContent>
                                        </Select>
                                      </div>
                                    ))}

                                    {/* Item 17: Projetos (SAP Desktop Name for CostingCode4 / ProjectCode) */}
                                    <div className="group space-y-3 bg-white p-5 border border-evo-bg shadow-sm transition-all hover:border-evo-teal/50 hover:shadow-md">
                                      <div className="flex items-center justify-between border-b border-evo-bg pb-2 mb-2">
                                        <Label className="text-[11px] font-black uppercase tracking-[0.15em] text-evo-teal text-left">Projetos</Label>
                                        <div className="text-[9px] font-bold text-evo-dark/30">CostingCode4 / Proj</div>
                                      </div>
                                      <Select
                                        value={item.CostingCode4 || item.ProjectCode || 'none'}
                                        onValueChange={(val) => {
                                          const projVal = val === 'none' ? undefined : val;
                                          setOrderItems(orderItems.map((it, i) => i === idx ? {
                                            ...it,
                                            CostingCode4: projVal,
                                            ProjectCode: projVal
                                          } : it));
                                        }}
                                      >
                                        <SelectTrigger className="w-full h-11 rounded-none border-evo-bg bg-evo-bg/10 text-[10px] font-black uppercase tracking-tight shadow-none group-hover:bg-white transition-colors">
                                          <SelectValue placeholder="Selecionar Projeto / WO">
                                            {(() => {
                                              const currentCode = item.CostingCode4 || item.ProjectCode;
                                              if (!currentCode || currentCode === 'none') return 'Selecionar Projeto / WO';
                                              const matchProj = projects.find((p: any) => p.Code === currentCode);
                                              return matchProj ? `${matchProj.Code} - ${matchProj.Name}` : currentCode;
                                            })()}
                                          </SelectValue>
                                        </SelectTrigger>
                                        <SelectContent className="rounded-none min-w-[320px] border-evo-bg shadow-xl">
                                          <SelectItem value="none" className="text-[10px] font-bold uppercase tracking-widest text-evo-dark/40 py-3">Nenhum Selecionado</SelectItem>
                                          {projects.map((p: any) => (
                                            <SelectItem key={p.Code} value={p.Code} className="text-[11px] uppercase font-bold tracking-wider py-3 border-b border-gray-50 last:border-0">
                                              <span className="text-evo-teal font-black mr-2">{p.Code}</span> {p.Name}
                                            </SelectItem>
                                          ))}
                                        </SelectContent>
                                      </Select>
                                    </div>

                                    {/* Utilização Fiscal: Herdada automaticamente do cabeçalho do documento */}
                                    <div className="group space-y-2 bg-slate-50 p-5 border border-slate-200 shadow-sm sm:col-span-2">
                                      <div className="flex items-center justify-between border-b border-slate-200 pb-2 mb-1">
                                        <Label className="text-[11px] font-black uppercase tracking-[0.15em] text-evo-teal text-left">
                                          Nat. da Operação / Utilização Fiscal
                                        </Label>
                                        <span className="text-[9px] font-bold text-slate-500 uppercase">
                                          Herdada do Cabeçalho
                                        </span>
                                      </div>
                                      <div className="flex items-center gap-2 pt-1">
                                        <span className="text-xs font-bold text-evo-dark">
                                          {selectedUsage ? (() => {
                                            const matchUsage = usages.find((u: any) => String(u.ID) === String(selectedUsage));
                                            return matchUsage ? `[${matchUsage.ID}] ${matchUsage.Usage}` : `Utilização ${selectedUsage}`;
                                          })() : (
                                            <span className="text-amber-700 font-semibold italic">
                                              Informe a Utilização Fiscal no cabeçalho do documento (campo acima)
                                            </span>
                                          )}
                                        </span>
                                      </div>
                                    </div>
                                  </div>
                                </div>

                                <div className="p-6 pt-0 mt-auto flex justify-end border-t border-evo-bg pt-6 bg-gray-50/50">
                                  <DialogClose render={
                                    <Button className="evo-button-primary rounded-none px-12 h-12 text-[10px] font-black uppercase tracking-[0.2em] shadow-lg hover:translate-y-[-1px] transition-all" onClick={() => {
                                      toast.success('Configuração contábil aplicada ao item.');
                                    }}>
                                      Confirmar Contabilidade
                                    </Button>
                                  } />
                                </div>
                              </div>
                            </DialogContent>
                          </Dialog>
                        </TableCell>
                        <TableCell className="px-2 py-4">
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 text-rose-500 hover:bg-rose-50 rounded-none opacity-0 group-hover:opacity-100 transition-opacity"
                            onClick={() => setOrderItems(orderItems.filter((_, i) => i !== idx))}
                          >
                            <X className="w-4 h-4" />
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                    {orderItems.length === 0 && (
                      <TableRow>
                        <TableCell colSpan={5} className="text-center py-16">
                          <p className="text-[10px] font-black uppercase tracking-[0.3em] text-evo-dark/20 italic">Vazio. Aguardando seleção de itens.</p>
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </section>
        </div>

        {/* Sidebar Context */}
        <div className="lg:col-span-4 space-y-10">
          {/* BP Selection (Items 5 & 13: Supplier Modal with CNPJ & Only F codes) */}
          <CustomerSelectionModal
            isOpen={isSupplierModalOpen}
            onClose={() => setIsSupplierModalOpen(false)}
            partnerType="supplier"
            title="Selecionar Fornecedor (Iniciados com F • CNPJ)"
            onSelect={(bp) => {
              setSelectedSupplier(bp);
              if (bp.PayTermsGrpCode !== undefined && bp.PayTermsGrpCode !== null) {
                handlePaymentGroupChange(String(bp.PayTermsGrpCode));
              }
            }}
          />

          <section className="space-y-4">
            <h2 className="text-[10px] font-black uppercase tracking-[0.3em] text-evo-teal">
              {isRequest ? 'Fornecedor Sugerido (Opcional)' : 'Fornecedor (Iniciados com F)'}
            </h2>
            <Card className="evo-card border-none">
              <CardContent className="pt-8 pb-8 px-8 space-y-6">
                {selectedSupplier ? (
                  <div className="p-6 bg-evo-dark text-white rounded-none relative overflow-hidden group">
                    <div className="absolute top-0 right-0 w-16 h-16 bg-evo-teal/20 -translate-y-1/2 translate-x-1/2 rounded-full" />
                    <div className="relative z-10">
                      <p className="text-[11px] font-black uppercase tracking-tight truncate leading-tight">{selectedSupplier.CardName}</p>
                      <p className="text-[9px] font-bold tracking-[0.2em] text-evo-teal mt-1">{selectedSupplier.CardCode}</p>
                      <div className="mt-4 flex items-center justify-between">
                        <span className="text-[8px] uppercase tracking-widest font-black text-white/30">CNPJ / Tax ID</span>
                        <span className="text-[10px] font-mono font-bold text-white/90">{selectedSupplier.FederalTaxID || selectedSupplier.federalTaxId || '-'}</span>
                      </div>
                      <div className="flex items-center gap-3 mt-4">
                        <Button
                          variant="link"
                          className="p-0 h-auto text-[9px] uppercase tracking-widest font-black text-evo-teal hover:text-teal-300"
                          onClick={() => setIsSupplierModalOpen(true)}
                        >
                          [ Trocar na Lista c/ CNPJ ]
                        </Button>
                        <Button
                          variant="link"
                          className="p-0 h-auto text-[9px] uppercase tracking-widest font-black text-rose-400 hover:text-rose-300"
                          onClick={() => setSelectedSupplier(null)}
                        >
                          [ Remover ]
                        </Button>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-col gap-3.5 w-full">
                    <Button
                      type="button"
                      onClick={() => setIsSupplierModalOpen(true)}
                      className="w-full h-11 rounded-none bg-evo-dark hover:bg-evo-teal hover:text-evo-dark text-white text-[10px] font-black uppercase tracking-widest flex items-center justify-center gap-2 shadow-md transition-all shrink-0"
                    >
                      <Building2 className="w-4 h-4 text-evo-teal" />
                      Selecionar Fornecedor (Modal c/ CNPJ)
                    </Button>
                    <div className="flex items-center gap-2 w-full">
                      <div className="relative flex-1">
                        <Search className="w-3.5 h-3.5 text-evo-dark/40 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <Input
                          placeholder="BUSCAR FORNECEDOR (CÓD F, NOME OU CNPJ)..."
                          className="h-11 pl-9 pr-3 rounded-none border-evo-bg bg-evo-bg/30 text-[10px] font-bold uppercase tracking-widest w-full"
                          value={supplierSearch}
                          onChange={(e) => setSupplierSearch(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              searchSuppliers();
                            }
                          }}
                        />
                      </div>
                      <Button
                        type="button"
                        onClick={() => searchSuppliers()}
                        className="h-11 px-4 rounded-none bg-evo-dark hover:bg-evo-teal hover:text-evo-dark text-white text-[10px] font-black uppercase tracking-wider shrink-0 transition-all"
                        title="Buscar Fornecedores no SAP"
                      >
                        Buscar
                      </Button>
                    </div>
                    {suppliers.length > 0 && (
                      <div className="max-h-72 overflow-y-auto border border-evo-bg divide-y divide-evo-bg bg-white shadow-inner">
                        {suppliers.map(s => (
                          <button
                            key={s.CardCode}
                            type="button"
                            className="w-full text-left p-3.5 hover:bg-evo-teal/10 transition-all group cursor-pointer border-none outline-none block relative z-30"
                            onClick={(e) => {
                              e.preventDefault();
                              e.stopPropagation();
                              setSelectedSupplier(s);
                              if (s.PayTermsGrpCode !== undefined && s.PayTermsGrpCode !== null) {
                                handlePaymentGroupChange(String(s.PayTermsGrpCode));
                              }
                            }}
                          >
                            <p className="text-[10px] font-black uppercase tracking-tight text-evo-dark group-hover:text-evo-teal leading-tight pointer-events-none">{s.CardName}</p>
                            <div className="flex items-center justify-between mt-1 pointer-events-none">
                              <span className="text-[9px] font-bold tracking-[0.2em] text-evo-teal">{s.CardCode}</span>
                              {s.FederalTaxID && (
                                <span className="text-[9px] font-mono font-bold text-slate-500">CNPJ: {s.FederalTaxID}</span>
                              )}
                            </div>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </CardContent>
            </Card>
          </section>

          {/* Item 10: Drag-and-Drop Attachments Box on Request, Quotation & Order */}
          {allowAttachments && (
            <section className="space-y-4">
              <h2 className="text-[10px] font-black uppercase tracking-[0.3em] text-evo-teal">Enviar Anexos (Clique ou Arraste)</h2>
              <Card className="evo-card border-none">
                <CardContent className="pt-8 pb-8 px-8 space-y-6">
                  <Label
                    htmlFor="attachments"
                    className="cursor-pointer block"
                    onDragOver={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      if (!isDraggingAttachments) setIsDraggingAttachments(true);
                    }}
                    onDragLeave={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      setIsDraggingAttachments(false);
                    }}
                    onDrop={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      setIsDraggingAttachments(false);
                      if (e.dataTransfer?.files && e.dataTransfer.files.length > 0) {
                        const dropped = Array.from(e.dataTransfer.files);
                        setSelectedFiles(prev => [...prev, ...dropped]);
                        toast.success(`${dropped.length} arquivo(s) anexado(s)!`);
                      }
                    }}
                  >
                    <div className={`border-2 border-dashed rounded-none p-8 text-center transition-all group ${
                      isDraggingAttachments
                        ? 'border-evo-teal bg-evo-teal/10 scale-[1.01]'
                        : 'border-evo-dark/20 bg-evo-bg/20 hover:border-evo-teal'
                    }`}>
                      <Plus className="w-8 h-8 text-evo-teal mx-auto mb-2 group-hover:scale-110 transition-transform" />
                      <p className="text-[10px] font-black uppercase tracking-widest text-evo-dark">
                        Clique para selecionar ou Arraste e Solte os arquivos aqui
                      </p>
                      <p className="text-[9px] font-bold text-evo-dark/40 uppercase tracking-wider mt-1">
                        Cotações, propostas, especificações técnicas, PDFs, planilhas ou imagens
                      </p>
                    </div>
                    <input
                      id="attachments"
                      type="file"
                      multiple
                      className="hidden"
                      onChange={(e) => {
                        if (e.target.files) {
                          setSelectedFiles([...selectedFiles, ...Array.from(e.target.files)]);
                        }
                      }}
                    />
                  </Label>

                  {selectedFiles.length > 0 && (
                    <div className="space-y-2 border-t border-evo-bg pt-4">
                      {selectedFiles.map((file, idx) => (
                        <div key={idx} className="flex items-center justify-between p-3 bg-evo-bg/50 border-l-2 border-evo-teal text-[10px] font-bold uppercase tracking-tight">
                          <span className="truncate max-w-[180px]">{file.name}</span>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-6 w-6 text-rose-500 hover:bg-rose-50"
                            onClick={() => setSelectedFiles(selectedFiles.filter((_, i) => i !== idx))}
                          >
                            <X className="w-3 h-3" />
                          </Button>
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            </section>
          )}

          {/* Totals Section Context */}
          <Card className="bg-evo-dark border-none rounded-none shadow-2xl relative overflow-hidden">
            <div className="absolute top-0 left-0 w-full h-1 bg-evo-teal" />
            <CardContent className="pt-10 pb-10 px-8">
              <p className="text-[10px] font-black uppercase tracking-[0.3em] text-white/30 text-center mb-6">Total do Documento</p>
              <div className="text-center">
                <span className="text-white/40 text-xs font-black mr-2 opacity-50">R$</span>
                <span className="text-4xl font-black text-white tracking-tighter">
                  {orderItems.reduce((acc, curr) => acc + (curr.Quantity * curr.Price), 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                </span>
              </div>
              <div className="mt-8 pt-8 border-t border-white/5 flex flex-col gap-3">
                <div className="flex justify-between items-center text-[9px] font-black uppercase tracking-[0.2em] text-white/50">
                  <span>Itens Selecionados</span>
                  <span>{orderItems.length} SKUs</span>
                </div>
                <div className="flex justify-between items-center text-[9px] font-black uppercase tracking-[0.2em] text-white/50">
                  <span>Status do Processo</span>
                  <span className="text-evo-teal">Validado</span>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </motion.div>
  );
}

interface EmailModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: (to: string, cc: string, subject: string, body: string) => void;
  defaultTo: string;
  defaultCC: string;
  docEntry: number;
  portalUrl: string;
}

function EmailQuotationModal({ isOpen, onClose, onConfirm, defaultTo, defaultCC, docEntry, portalUrl }: EmailModalProps) {
  const [to, setTo] = useState(defaultTo);
  const [cc, setCc] = useState(defaultCC);
  const [subject, setSubject] = useState(`Solicitação de Cotação - Oferta #${docEntry}`);
  const [body, setBody] = useState(`Prezado fornecedor,\n\nFavor preencher sua proposta comercial no link abaixo para a oferta #${docEntry}:\n\n${portalUrl}\n\nAtenciosamente,\nSetor de Compras Qualitech`);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-evo-dark/80 backdrop-blur-sm">
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        className="bg-white rounded-none w-full max-w-xl overflow-hidden shadow-2xl"
      >
        <div className="bg-evo-dark p-6 border-b border-white/10 flex justify-between items-center">
          <div>
            <h3 className="text-sm font-black text-evo-teal uppercase tracking-widest">Enviar Proposta Comercial</h3>
            <p className="text-[10px] text-white/40 uppercase font-bold tracking-tight">Oferta de Compra #{docEntry}</p>
          </div>
          <Button variant="ghost" size="icon" onClick={onClose} className="text-white hover:bg-white/10">
            <X className="w-5 h-5" />
          </Button>
        </div>

        <div className="p-8 space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label className="text-[10px] font-black uppercase tracking-widest text-evo-dark/60">Para (Fornecedor)</Label>
              <Input
                value={to}
                onChange={e => setTo(e.target.value)}
                className="rounded-none border-evo-bg bg-evo-bg/20 font-bold text-xs"
              />
            </div>
            <div className="space-y-2">
              <Label className="text-[10px] font-black uppercase tracking-widest text-evo-dark/60">Cópia (CC)</Label>
              <Input
                value={cc}
                onChange={e => setCc(e.target.value)}
                className="rounded-none border-evo-bg bg-evo-bg/20 font-bold text-xs"
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label className="text-[10px] font-black uppercase tracking-widest text-evo-dark/60">Assunto</Label>
            <Input
              value={subject}
              onChange={e => setSubject(e.target.value)}
              className="rounded-none border-evo-bg bg-evo-bg/20 font-bold text-xs"
            />
          </div>

          <div className="space-y-2">
            <Label className="text-[10px] font-black uppercase tracking-widest text-evo-dark/60">Mensagem</Label>
            <textarea
              value={body}
              onChange={e => setBody(e.target.value)}
              className="w-full h-40 border border-evo-bg bg-evo-bg/10 p-4 text-xs font-medium rounded-none focus:ring-1 focus:ring-evo-teal focus:outline-none transition-all"
            />
          </div>
        </div>

        <div className="p-6 bg-evo-bg/30 border-t border-evo-bg flex justify-end gap-4">
          <Button variant="ghost" onClick={onClose} className="rounded-none text-[10px] font-black uppercase tracking-widest">
            Cancelar
          </Button>
          <Button
            onClick={() => onConfirm(to, cc, subject, body)}
            className="evo-button-primary rounded-none h-12 px-8 flex items-center gap-2"
          >
            <LogOut className="w-4 h-4 rotate-180" /> CONFIRMAR E ABRIR E-MAIL
          </Button>
        </div>
      </motion.div>
    </div>
  );
}

function ListOrdersView({
  selectedDocEntry,
  onBack,
  onViewDetails,
  title = "Pedidos de Compra",
  fetchOrders = sapService.getPurchaseOrders,
  fetchOrderDetail = sapService.getPurchaseOrder,
  userEmail = "",
  onCopyToQuotation
}: {
  key?: string,
  selectedDocEntry: number | null,
  onBack: () => void,
  onViewDetails: (id: number) => void,
  title?: string,
  fetchOrders?: (options?: any) => Promise<any[]>,
  fetchOrderDetail?: (id: number, isDraft?: boolean) => Promise<any>,
  userEmail?: string,
  onCopyToQuotation?: (order: any) => void
}) {
  const [orders, setOrders] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [filters, setFilters] = useState<DocumentFilters>({
    docNum: '',
    wo: '',
    po: '',
    clientCode: '',
    clientName: '',
    clientCnpj: ''
  });
  const [appliedFilters, setAppliedFilters] = useState<DocumentFilters>({
    docNum: '',
    wo: '',
    po: '',
    clientCode: '',
    clientName: '',
    clientCnpj: ''
  });
  const [statusFilter, setStatusFilter] = useState<'all' | 'open' | 'closed'>('all');
  const [draftsOnly, setDraftsOnly] = useState<boolean>(false);
  const [buyerFilter, setBuyerFilter] = useState<string>('all');
  const [buyersList, setBuyersList] = useState<any[]>([]);
  const [updatingBuyerDocEntry, setUpdatingBuyerDocEntry] = useState<number | null>(null);
  const [mapDoc, setMapDoc] = useState<any | null>(null);
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(20);
  const [hasMore, setHasMore] = useState(true);
  const [selectedOrder, setSelectedOrder] = useState<any>(null);
  const [isDetailLoading, setIsDetailLoading] = useState(false);
  const [isEmailModalOpen, setIsEmailModalOpen] = useState(false);
  const [supplierEmail, setSupplierEmail] = useState('');
  const [isPrintModalOpen, setIsPrintModalOpen] = useState(false);
  const [orderForPrint, setOrderForPrint] = useState<any>(null);
  const [editingDoc, setEditingDoc] = useState<any | null>(null);
  const [isOpeningEdit, setIsOpeningEdit] = useState<boolean>(false);

  const isPurchaseRequestView = title.includes('Solicita');
  const currentTypeHint = isPurchaseRequestView
    ? 'request'
    : title.includes('Cota') || title.includes('Oferta')
    ? 'quotation'
    : title.includes('Adiantamento')
    ? 'downpayment'
    : 'order';

  const resolvedUpdateOrder = (docEntry: number, data: any, isDraft = false, email?: string) => {
    if (currentTypeHint === 'request') return sapService.updatePurchaseRequest(docEntry, data, isDraft, email);
    if (currentTypeHint === 'quotation') return sapService.updatePurchaseQuotation(docEntry, data, isDraft, email);
    if (currentTypeHint === 'downpayment') return sapService.updatePurchaseDownPayment(docEntry, data, isDraft, email);
    return sapService.updatePurchaseOrder(docEntry, data, isDraft, email);
  };

  const handleOpenEdit = async (doc: any) => {
    if (!doc?.DocEntry) return;
    setIsOpeningEdit(true);
    try {
      const isDraftDoc = Boolean(doc._isDraft || draftsOnly);
      let fullDoc = doc;
      try {
        const fetched = await fetchOrderDetail(doc.DocEntry, isDraftDoc);
        if (fetched && (fetched.DocEntry || fetched.DocumentLines)) {
          fullDoc = { ...doc, ...fetched, _isDraft: isDraftDoc };
        }
      } catch {
        fullDoc = { ...doc, _isDraft: isDraftDoc };
      }
      setEditingDoc(fullDoc);
    } catch (err: any) {
      toast.error('Erro ao abrir documento para edição.');
    } finally {
      setIsOpeningEdit(false);
    }
  };

  useEffect(() => {
    sapService.getBuyers().then((res) => {
      if (Array.isArray(res)) setBuyersList(res);
    }).catch(() => {});
  }, []);

  const resolveOrderBuyer = (order: any) => {
    if (!order) return { code: -1, name: '-Nenhum comprador-', email: '', phone: '' };
    const code = Number(order.SalesPersonCode ?? -1);
    const match = buyersList.find((b: any) => Number(b.SalesEmployeeCode ?? b.code) === code);
    if (match) {
      const bCode = Number(match.SalesEmployeeCode ?? match.code);
      const bName = match.SalesEmployeeName || match.name || '-Nenhum comprador-';
      const bEmail = match.Email || match.contactEmail || order.BuyerEmail || '';
      const bPhone = match.Phone || match.Telephone || match.Mobile || match.contactPhone || order.BuyerPhone || '';
      return {
        code: bCode,
        name: bName,
        email: bEmail,
        phone: bPhone
      };
    }
    return {
      code,
      name: order.BuyerName || (code > 0 ? `Comprador #${code}` : '-Nenhum comprador-'),
      email: order.BuyerEmail || '',
      phone: order.BuyerPhone || ''
    };
  };

  const handleChangeOrderBuyer = async (order: any, newSalesPersonCode: number) => {
    if (!order?.DocEntry) return;
    setUpdatingBuyerDocEntry(order.DocEntry);
    try {
      await sapService.updatePurchaseRequest(
        order.DocEntry,
        { SalesPersonCode: newSalesPersonCode },
        Boolean(order._isDraft)
      );
      const matched = buyersList.find((b: any) => Number(b.SalesEmployeeCode ?? b.code) === Number(newSalesPersonCode));
      const matchedName = matched?.SalesEmployeeName || matched?.name || '-Nenhum comprador-';
      const updatedFields = {
        SalesPersonCode: newSalesPersonCode,
        BuyerName: matchedName,
        BuyerEmail: matched?.Email || matched?.contactEmail || '',
        BuyerPhone: matched?.Phone || matched?.Telephone || matched?.Mobile || matched?.contactPhone || ''
      };
      setOrders((prev) =>
        prev.map((item) => (item.DocEntry === order.DocEntry ? { ...item, ...updatedFields } : item))
      );
      if (selectedOrder && selectedOrder.DocEntry === order.DocEntry) {
        setSelectedOrder((prev: any) => (prev ? { ...prev, ...updatedFields } : prev));
      }
      toast.success(`Comprador alterado para "${matched?.name || newSalesPersonCode}" na Solicitação #${order.DocNum || order.DocEntry}!`);
    } catch (err: any) {
      toast.error(err?.response?.data?.error?.message?.value || err?.message || 'Erro ao alterar o comprador da solicitação.');
    } finally {
      setUpdatingBuyerDocEntry(null);
    }
  };

  const handleOpenPrintModal = (orderToPrint: any) => {
    setOrderForPrint(orderToPrint);
    setIsPrintModalOpen(true);
  };

  const defaultTableName = currentTypeHint === "request" ? "OPRQ" : currentTypeHint === "quotation" ? "OPQT" : currentTypeHint === "downpayment" ? "ODPO" : "OPOR";
  const defaultObjType = currentTypeHint === "request" ? "1470000113" : currentTypeHint === "quotation" ? "540000006" : currentTypeHint === "downpayment" ? "204" : "22";

  const handleCancelOrDeleteOrder = async (orderToCancel: any) => {
    if (!orderToCancel?.DocEntry) return;
    const isDraftDoc = Boolean(orderToCancel._isDraft);
    const objType = orderToCancel.ObjectType || defaultObjType;
    const tableCode = orderToCancel.TargetTable || defaultTableName;
    const confirmMsg = isDraftDoc
      ? `Deseja cancelar/excluir o Esboço ODRF (ObjType 112) #${orderToCancel.DocNum || orderToCancel.DocEntry} (vinculado ao ObjType ${objType} - ${tableCode})?`
      : `Deseja cancelar o documento #${orderToCancel.DocNum || orderToCancel.DocEntry} (${tableCode} - ObjType ${objType}) no SAP Business One?`;
    if (!window.confirm(confirmMsg)) return;
    try {
      await sapService.cancelMarketingDocument(
        objType,
        orderToCancel.DocEntry,
        isDraftDoc,
        "Cancelado/excluído pelo usuário no Portal de Compras",
        userEmail
      );
      setOrders((prev) => prev.filter((o: any) => o.DocEntry !== orderToCancel.DocEntry));
      if (selectedOrder && selectedOrder.DocEntry === orderToCancel.DocEntry) {
        onBack();
      }
      toast.success(isDraftDoc ? `Esboço ODRF #${orderToCancel.DocEntry} excluído/cancelado com sucesso!` : `Documento #${orderToCancel.DocNum || orderToCancel.DocEntry} cancelado com sucesso!`);
    } catch (err: any) {
      toast.error(err?.response?.data?.error?.message?.value || err?.response?.data?.error || err?.message || "Erro ao cancelar/excluir documento.");
    }
  };

  const handleSendEmail = (to: string, cc: string, subject: string, body: string) => {
    const mailtoUrl = `mailto:${to}?cc=${cc}&subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    window.location.href = mailtoUrl;
    setIsEmailModalOpen(false);
  };

  useEffect(() => {
    if (selectedDocEntry) {
      handleFetchOrderDetail(selectedDocEntry);
    } else {
      setSelectedOrder(null);
      setSupplierEmail('');
    }
  }, [selectedDocEntry]);

  const handleFetchOrderDetail = async (docEntry: number) => {
    setIsDetailLoading(true);
    try {
      const targetOrder = orders.find((o: any) => o.DocEntry === docEntry);
      const isDraft = Boolean(targetOrder?._isDraft || draftsOnly);
      const data = await fetchOrderDetail(docEntry, isDraft);
      setSelectedOrder(data);

      // Fetch Supplier Email if CardCode exists
      if (data.CardCode) {
        try {
          const bp = await sapService.getBusinessPartner(data.CardCode);
          setSupplierEmail(bp.EmailAddress || '');
        } catch (e) {
          console.error('Erro ao buscar e-mail do fornecedor');
        }
      }
    } catch (error) {
      toast.error('Erro ao carregar detalhes.');
      onBack();
    } finally {
      setIsDetailLoading(false);
    }
  };

  const handleFetchOrders = async (
    targetPage = page,
    targetFilters = appliedFilters,
    targetPageSize = pageSize,
    targetDraftsOnly = draftsOnly
  ) => {
    setIsLoading(true);
    try {
      // Determine query search string for SAP Service Layer with customer auto-resolution
      let clientTarget = targetFilters.clientCode;
      if (!clientTarget && targetFilters.clientName) {
        const match = sapService.findCustomerMatch(targetFilters.clientName);
        clientTarget = match ? match.CardCode : targetFilters.clientName;
      }
      // When searching by WO, pass wo explicitly to getOrders and do not pass it as searchTarget (which causes DocNum OData match failure)
      const searchTarget = targetFilters.docNum || clientTarget || targetFilters.po || '';
      const data = await fetchOrders({
        skip: targetPage * targetPageSize,
        top: (clientTarget && targetFilters.wo) ? Math.max(targetPageSize, 100) : targetPageSize,
        search: searchTarget,
        draftsOnly: targetDraftsOnly
      });
      const orderList = Array.isArray(data) ? data : [];
      setOrders(orderList);
      setHasMore(orderList.length >= targetPageSize);
    } catch (error) {
      toast.error('Erro ao carregar registros.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleToggleDraftsOnly = (val: boolean) => {
    setDraftsOnly(val);
    setPage(0);
    handleFetchOrders(0, appliedFilters, pageSize, val);
  };

  useEffect(() => {
    setPage(0);
    handleFetchOrders(0, appliedFilters, pageSize);
  }, [fetchOrders]);

  const handleApplySearch = (targetFilters = filters) => {
    setPage(0);
    setAppliedFilters(targetFilters);
    handleFetchOrders(0, targetFilters, pageSize);
  };

  const handleClearSearch = () => {
    const emptyFilters: DocumentFilters = {
      docNum: '',
      wo: '',
      po: '',
      clientCode: '',
      clientName: '',
      clientCnpj: ''
    };
    setFilters(emptyFilters);
    setAppliedFilters(emptyFilters);
    setBuyerFilter('all');
    setPage(0);
    handleFetchOrders(0, emptyFilters, pageSize);
  };

  const handlePageChange = (newPage: number) => {
    if (newPage < 0) return;
    setPage(newPage);
    handleFetchOrders(newPage, appliedFilters, pageSize);
  };

  const handlePageSizeChange = (newSize: number) => {
    setPageSize(newSize);
    setPage(0);
    handleFetchOrders(0, appliedFilters, newSize);
  };

  const filteredOrders = orders.filter((order) => {
    // 1. Status Filter
    const isOpen = order.DocumentStatus === 'bost_Open' || order.DocumentStatus === 'O';
    const matchesStatus = statusFilter === 'all' ||
      (statusFilter === 'open' && isOpen) ||
      (statusFilter === 'closed' && !isOpen);
    if (!matchesStatus) return false;

    // 1b. Buyer Filter (Comprador)
    if (buyerFilter !== 'all') {
      const orderBuyerCode = String(order.SalesPersonCode ?? '-1');
      if (orderBuyerCode !== String(buyerFilter)) return false;
    }

    // 2. DocNum
    if (appliedFilters.docNum.trim()) {
      const term = appliedFilters.docNum.trim().toLowerCase();
      const docNumStr = String(order.DocNum || '').toLowerCase();
      const docEntryStr = String(order.DocEntry || '').toLowerCase();
      if (!docNumStr.includes(term) && !docEntryStr.includes(term)) return false;
    }

    // 3. WO
    if (appliedFilters.wo.trim()) {
      const term = appliedFilters.wo.trim().toLowerCase();
      const docWo = getDocumentWO(order).toLowerCase();
      if (!docWo.includes(term)) return false;
    }

    // 4. PO
    if (appliedFilters.po.trim()) {
      const term = appliedFilters.po.trim().toLowerCase();
      const docPo = String(order.NumAtCard || order.U_POCliente || order.U_NumAtCard || '').toLowerCase();
      if (!docPo.includes(term)) return false;
    }

    // 5. CNPJ Filter
    if (appliedFilters.clientCnpj && appliedFilters.clientCnpj.trim()) {
      const cleanFilter = appliedFilters.clientCnpj.replace(/\D/g, '');
      const orderCnpj = (
        order.TaxExtension?.TaxId0 ||
        order.TaxExtension?.TaxId4 ||
        order.FederalTaxID ||
        order.TaxIdNum ||
        order.CNPJ ||
        order.U_CNPJ ||
        order.U_B1SYS_BpSenCNPJ ||
        order.U_B1SYS_CNPJFromC ||
        ''
      );
      const cleanOrderCnpj = String(orderCnpj).replace(/\D/g, '');
      if (cleanFilter && !cleanOrderCnpj.includes(cleanFilter) && !String(orderCnpj).toLowerCase().includes(appliedFilters.clientCnpj.trim().toLowerCase())) {
        return false;
      }
    }

    // 6. Cliente / Entidade
    if (appliedFilters.clientCode.trim() || appliedFilters.clientName.trim()) {
      const codeTerm = appliedFilters.clientCode.trim().toLowerCase();
      const nameTerm = appliedFilters.clientName.trim();
      const docCode = String(order.CardCode || '').toLowerCase();
      const docName = String(order.CardName || order.RequesterName || '').toLowerCase();

      const matchesCode = codeTerm ? docCode.includes(codeTerm) : false;
      const matchesName = nameTerm ? (docName.includes(nameTerm.toLowerCase()) || matchPartnerQuery(order, nameTerm)) : false;

      if (!matchesCode && !matchesName) return false;
    }

    return true;
  });

  const getOrderCnpj = (order: any) => {
    const raw = (
      order?.TaxExtension?.TaxId0 ||
      order?.TaxExtension?.TaxId4 ||
      order?.FederalTaxID ||
      order?.TaxIdNum ||
      order?.CNPJ ||
      order?.U_CNPJ ||
      order?.U_B1SYS_BpSenCNPJ ||
      order?.U_B1SYS_CNPJFromC ||
      ''
    );
    if (!raw || raw === '-') return '-';
    const clean = String(raw).replace(/\D/g, '');
    if (clean.length === 14) {
      return clean.replace(/^(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})$/, '$1.$2.$3/$4-$5');
    }
    if (clean.length === 11) {
      return clean.replace(/^(\d{3})(\d{3})(\d{3})(\d{2})$/, '$1.$2.$3-$4');
    }
    return String(raw);
  };

  const getOrderPO = (order: any) => {
    return (
      order?.NumAtCard ||
      order?.U_POCliente ||
      order?.U_NumPO ||
      order?.PoNum ||
      order?.U_NumAtCard ||
      order?.DocumentLines?.[0]?.PoNum ||
      '-'
    );
  };

  const appliedFiltersSummary = useMemo(() => {
    const parts: string[] = [];
    if (appliedFilters.docNum) parts.push(`Nº: ${appliedFilters.docNum}`);
    if (appliedFilters.clientCnpj) parts.push(`CNPJ: ${appliedFilters.clientCnpj}`);
    if (appliedFilters.wo) parts.push(`WO: ${appliedFilters.wo}`);
    if (appliedFilters.po) parts.push(`PO: ${appliedFilters.po}`);
    if (appliedFilters.clientCode || appliedFilters.clientName) {
      parts.push(`Entidade: ${appliedFilters.clientCode ? `[${appliedFilters.clientCode}] ` : ''}${appliedFilters.clientName || ''}`);
    }
    return parts.length > 0 ? parts.join(' | ') : null;
  }, [appliedFilters]);

  if (editingDoc) {
    const editFormTitle = currentTypeHint === 'request'
      ? 'Nova Solicitação de Compra'
      : currentTypeHint === 'quotation'
      ? 'Nova Cotação de Compra'
      : currentTypeHint === 'downpayment'
      ? 'Novo Adiantamento a Fornecedor'
      : 'Novo Pedido de Compra';

    return (
      <CreateOrderView
        key={`edit-${currentTypeHint}-${editingDoc.DocEntry}`}
        title={editFormTitle}
        userEmail={userEmail}
        allowAttachments={true}
        editingDoc={editingDoc}
        onUpdate={resolvedUpdateOrder}
        onCancelEdit={() => setEditingDoc(null)}
        onSavedEdit={async () => {
          const editedEntry = editingDoc.DocEntry;
          setEditingDoc(null);
          await handleFetchOrders();
          if (selectedDocEntry && Number(selectedDocEntry) === Number(editedEntry)) {
            await handleFetchOrderDetail(editedEntry);
          }
        }}
      />
    );
  }

  if (selectedOrder || isDetailLoading) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="space-y-10"
      >
        <EmailQuotationModal
          isOpen={isEmailModalOpen}
          onClose={() => setIsEmailModalOpen(false)}
          onConfirm={handleSendEmail}
          defaultTo={supplierEmail}
          defaultCC={userEmail || ''}
          docEntry={selectedOrder?.DocEntry || 0}
          portalUrl={`${window.location.origin}${window.location.pathname}?portal=quotation&id=${selectedOrder?.DocEntry}`}
        />
        <div className="flex items-center gap-6">
          <Button variant="ghost" size="icon" onClick={onBack} className="h-10 w-10 text-evo-dark hover:bg-evo-teal/10 hover:text-evo-teal transition-all rounded-none">
            <X className="w-5 h-5" />
          </Button>
          <div>
            <h1 className="text-3xl font-black tracking-tighter text-evo-dark uppercase">
              {isDetailLoading ? 'CARREGANDO...' : `${title.includes('Solicita') ? 'Solicitação' : title.includes('Cota') ? 'Cotação' : title.includes('Adiantamento') ? 'Adiantamento' : 'Pedido'} #${selectedOrder?.DocNum || selectedOrder?.DocEntry}`}
            </h1>
            <p className="text-[10px] font-black uppercase tracking-[0.3em] text-evo-teal">Protocolo Gerado via Service Layer</p>
          </div>
          {selectedOrder && (
            <div className="flex flex-wrap items-center gap-2 ml-auto">
              {(selectedOrder._isDraft || (selectedOrder.DocumentStatus !== 'bost_Close' && selectedOrder.Cancelled !== 'tYES')) && (
                <Button
                  variant="default"
                  size="sm"
                  disabled={isOpeningEdit}
                  onClick={() => handleOpenEdit(selectedOrder)}
                  className="rounded-none bg-blue-600 hover:bg-blue-700 text-white text-[10px] font-black uppercase tracking-widest flex items-center gap-2 shadow-sm"
                  title={selectedOrder._isDraft ? 'Editar Esboço ODRF (ObjType 112)' : 'Editar Documento no SAP'}
                >
                  <Edit className="w-3.5 h-3.5" />
                  {isOpeningEdit ? 'Carregando...' : (selectedOrder._isDraft ? 'Editar Esboço' : 'Editar Documento')}
                </Button>
              )}
              {(selectedOrder._isDraft || (selectedOrder.DocumentStatus !== 'bost_Close' && selectedOrder.Cancelled !== 'tYES')) && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handleCancelOrDeleteOrder(selectedOrder)}
                  className="rounded-none border-rose-500 text-rose-600 hover:bg-rose-600 hover:text-white text-[10px] font-black uppercase tracking-widest flex items-center gap-2 shadow-sm"
                  title={selectedOrder._isDraft ? 'Excluir/Cancelar Esboço ODRF (112)' : 'Cancelar Documento no SAP'}
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  {selectedOrder._isDraft ? 'Excluir Esboço' : 'Cancelar'}
                </Button>
              )}
              <Button
                variant="outline"
                size="sm"
                onClick={() => setMapDoc(selectedOrder)}
                className="rounded-none border-indigo-600 text-indigo-700 hover:bg-indigo-50 text-[10px] font-black uppercase tracking-widest flex items-center gap-2 shadow-sm"
                title="Visualizar Mapa de Relação (Documento Base e Destino)"
              >
                <GitBranch className="w-3.5 h-3.5" /> Mapa de Relação
              </Button>
              {isPurchaseRequestView && onCopyToQuotation && (
                <Button
                  variant="default"
                  size="sm"
                  onClick={() => onCopyToQuotation(selectedOrder)}
                  className="rounded-none bg-amber-600 hover:bg-amber-700 text-white text-[10px] font-black uppercase tracking-widest flex items-center gap-2 shadow-sm"
                  title="Copiar esta Solicitação de Compra para uma Nova Oferta de Compra (Cotação)"
                >
                  <Copy className="w-3.5 h-3.5" /> Copiar p/ Oferta de Compra
                </Button>
              )}
              {title === "Cotações de Compra" && (
                <>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      const url = `${window.location.origin}${window.location.pathname}?portal=quotation&id=${selectedOrder.DocEntry}`;
                      navigator.clipboard.writeText(url);
                      toast.success('Link do portal copiado para o fornecedor!');
                    }}
                    className="rounded-none border-evo-dark text-[10px] font-black uppercase tracking-widest flex items-center gap-2"
                  >
                    <Paperclip className="w-3 h-3" /> Copiar Link Portal
                  </Button>
                  <Button
                    variant="default"
                    size="sm"
                    onClick={() => setIsEmailModalOpen(true)}
                    className="rounded-none bg-evo-teal hover:bg-evo-teal/90 text-white text-[10px] font-black uppercase tracking-widest flex items-center gap-2"
                  >
                    <LogOut className="w-3 h-3 rotate-180" /> Enviar por E-mail
                  </Button>
                </>
              )}
              <Button
                variant="default"
                size="sm"
                onClick={() => handleOpenPrintModal(selectedOrder)}
                className="rounded-none bg-evo-teal hover:bg-evo-teal/90 text-white text-[10px] font-black uppercase tracking-widest flex items-center gap-2 shadow-sm"
                title="Visualizar Layout em PDF"
              >
                <Printer className="w-3.5 h-3.5" /> Layout Impressão (PDF)
              </Button>
            </div>
          )}
        </div>

        {isDetailLoading ? (
          <Card className="evo-card border-none p-24 text-center">
            <p className="text-[10px] font-black uppercase tracking-[0.4em] text-evo-dark/20 animate-pulse">Sincronizando metadados do documento...</p>
          </Card>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
            <div className="lg:col-span-8 space-y-10">
              <Card className="evo-card border-none">
                <CardHeader className="bg-evo-dark px-8 py-4">
                  <CardTitle className="text-[10px] font-black uppercase tracking-[0.3em] text-white/50">Itens do Documento</CardTitle>
                </CardHeader>
                <CardContent className="p-0">
                  <Table>
                    <TableHeader className="bg-evo-bg/50">
                      <TableRow className="border-evo-bg hover:bg-transparent">
                        <TableHead className="text-[9px] font-black uppercase tracking-[0.2em] text-evo-dark/50 px-8">Especificação</TableHead>
                        <TableHead className="text-[9px] font-black uppercase tracking-[0.2em] text-evo-dark/50 px-6">Qtd</TableHead>
                        <TableHead className="text-[9px] font-black uppercase tracking-[0.2em] text-evo-dark/50 px-6">Preço Unit.</TableHead>
                        <TableHead className="text-[9px] font-black uppercase tracking-[0.2em] text-evo-dark/50 px-6 text-right pr-8">Subtotal</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {selectedOrder?.DocumentLines?.map((line: any, idx: number) => (
                        <TableRow key={idx} className="border-evo-bg transition-colors hover:bg-evo-bg/40">
                          <TableCell className="px-8 py-5">
                            <p className="text-[11px] font-black uppercase tracking-tight text-evo-dark">{line.ItemDescription || line.ItemName || line.Dscription || '-'}</p>
                            <p className="text-[9px] font-bold text-evo-teal/60 tracking-widest">{line.ItemCode}</p>
                          </TableCell>
                          <TableCell className="px-6 py-5 font-bold text-xs text-evo-dark">
                            {line.Quantity} {line.MeasureUnit || line.UoM || line.UomCode || ""}
                          </TableCell>
                          <TableCell className="px-6 py-5 text-xs font-bold text-evo-dark/60">R$ {line.Price?.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</TableCell>
                          <TableCell className="px-6 py-5 text-right pr-8 font-black text-sm text-evo-dark">R$ {line.LineTotal?.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </CardContent>
              </Card>
            </div>

            <div className="lg:col-span-4 space-y-10">
              <Card className="evo-card border-none">
                <CardHeader className="bg-evo-dark px-8 py-4">
                  <CardTitle className="text-[10px] font-black uppercase tracking-[0.3em] text-white/50">Detalhes Gerais</CardTitle>
                </CardHeader>
                <CardContent className="p-8 space-y-6">
                  <div className="space-y-1">
                    <Label className="text-[9px] font-black uppercase tracking-widest text-evo-dark/40">
                      {isPurchaseRequestView ? 'Solicitante' : 'Fornecedor'}
                    </Label>
                    <p className="text-xs font-black uppercase tracking-tight text-evo-dark">
                      {isPurchaseRequestView
                        ? sanitizeDisplayRequester([selectedOrder?.RequesterName, selectedOrder?.Requester, selectedOrder?.CardName], selectedOrder?.RequesterEmail, '-')
                        : sanitizeDisplayRequester([selectedOrder?.CardName, selectedOrder?.RequesterName], selectedOrder?.RequesterEmail, '-')}
                    </p>
                    <p className="text-[9px] font-bold text-evo-teal tracking-[0.2em]">
                      {isPurchaseRequestView
                        ? (selectedOrder?.RequesterEmail || (isSapServiceUser(selectedOrder?.Requester) ? '' : (selectedOrder?.Requester || '')))
                        : (selectedOrder?.CardCode || '')}
                    </p>
                  </div>
                  {(() => {
                    const buyerInfo = resolveOrderBuyer(selectedOrder);
                    return (
                      <div className="space-y-2 p-3 bg-slate-50 border border-slate-200">
                        <Label className="text-[9px] font-black uppercase tracking-widest text-evo-dark/60 block">
                          Comprador(a) Responsável (SAP B1)
                        </Label>
                        {isPurchaseRequestView ? (
                          <select
                            value={String(selectedOrder?.SalesPersonCode ?? -1)}
                            disabled={updatingBuyerDocEntry === selectedOrder?.DocEntry}
                            onChange={(e) => handleChangeOrderBuyer(selectedOrder, Number(e.target.value))}
                            className="w-full h-9 px-2 bg-white border border-slate-300 text-xs font-bold text-evo-dark rounded-none focus:outline-none focus:border-evo-teal"
                          >
                            <option value="-1">-Nenhum comprador-</option>
                            {buyersList.filter((b: any) => Number(b.SalesEmployeeCode ?? b.code) !== -1).map((b: any) => {
                              const bCode = b.SalesEmployeeCode ?? b.code;
                              const bName = b.SalesEmployeeName || b.name || `Comprador #${bCode}`;
                              return (
                                <option key={bCode} value={String(bCode)}>
                                  {bName}
                                </option>
                              );
                            })}
                          </select>
                        ) : (
                          <p className="text-xs font-black uppercase text-evo-dark">{buyerInfo.name}</p>
                        )}
                        {(buyerInfo.email || buyerInfo.phone) && (
                          <div className="pt-1 border-t border-slate-200/80 space-y-0.5 text-[10px] font-semibold text-slate-600">
                            {buyerInfo.email && <p>E-mail: <span className="font-bold text-evo-teal">{buyerInfo.email}</span></p>}
                            {buyerInfo.phone && <p>Tel: <span className="font-bold text-slate-800">{buyerInfo.phone}</span></p>}
                          </div>
                        )}
                      </div>
                    );
                  })()}
                  <div className="space-y-1">
                    <Label className="text-[9px] font-black uppercase tracking-widest text-evo-dark/40">Data de Emissão</Label>
                    <p className="text-xs font-black text-evo-dark">{selectedOrder?.DocDate ? new Date(selectedOrder?.DocDate).toLocaleDateString('pt-BR') : '-'}</p>
                  </div>
                  <div className="space-y-1">
                    <Label className="text-[9px] font-black uppercase tracking-widest text-evo-dark/40">Status do Registro</Label>
                    <div className="mt-2">
                      <Badge className={`rounded-none text-[9px] uppercase font-bold px-2 py-0.5 border-none ${selectedOrder?.DocumentStatus === 'bost_Open' || selectedOrder?.DocumentStatus === 'O' ? 'bg-evo-teal text-white' : 'bg-evo-dark text-white opacity-60'}`}>
                        {selectedOrder?.DocumentStatus === 'bost_Open' || selectedOrder?.DocumentStatus === 'O' ? 'Aberto' : 'Encerrado'}
                      </Badge>
                    </div>
                  </div>
                  <div className="pt-8 border-t border-evo-bg">
                    <Label className="text-[9px] font-black uppercase tracking-widest text-evo-dark/40 block mb-2 text-center">Valor Bruto Total</Label>
                    <p className="text-3xl font-black text-evo-dark tracking-tighter text-center">R$ {selectedOrder?.DocTotal?.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</p>
                  </div>
                </CardContent>
              </Card>

              {/* Document Attachments Section in Order Detail */}
              <DocumentAttachmentsSection
                documentType="purchase-order"
                docId={selectedOrder?.DocEntry || 'draft'}
              />
            </div>
          </div>
        )}

        {/* Purchase Order Print Layout Modal in Detail View */}
        <PurchaseOrderPrintModal
          isOpen={isPrintModalOpen}
          onClose={() => setIsPrintModalOpen(false)}
          order={orderForPrint || selectedOrder}
          userEmail={userEmail}
        />
        {mapDoc && (
          <RelationshipMapModal
            doc={mapDoc}
            currentTypeHint={currentTypeHint}
            onClose={() => setMapDoc(null)}
          />
        )}
      </motion.div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      className="space-y-10"
    >
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tighter text-evo-dark uppercase">{title}</h1>
          <div className="h-1 w-12 bg-evo-teal rounded-full my-2" />
          <p className="text-xs font-bold uppercase tracking-widest text-evo-dark/40">Visão analítica dos registros integrados</p>
        </div>
      </div>

      <DocumentListFilterBar
        docNumberLabel={title.includes('Pedido') ? 'Nº Pedido Compra' : 'Nº Documento'}
        docNumberPlaceholder="Ex: 1029..."
        clientLabel={isPurchaseRequestView ? 'Solicitante' : 'Fornecedor (Início F)'}
        partnerType={isPurchaseRequestView ? 'all' : 'supplier'}
        filters={filters}
        onChangeFilters={setFilters}
        onSearch={handleApplySearch}
        onClear={handleClearSearch}
        onRefresh={() => handleFetchOrders(page, appliedFilters, pageSize, draftsOnly)}
        isLoading={isLoading}
        statusFilter={statusFilter}
        onChangeStatusFilter={setStatusFilter}
        draftsOnlyFilter={draftsOnly}
        onChangeDraftsOnlyFilter={handleToggleDraftsOnly}
        appliedFiltersSummary={appliedFiltersSummary}
        totalResults={filteredOrders.length}
      />

      {/* Filtro de Comprador (SAP B1) */}
      <div className="bg-white border border-evo-bg px-5 py-3.5 flex flex-wrap items-center justify-between gap-4 shadow-sm">
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-[10px] font-black uppercase tracking-widest text-evo-dark/60 flex items-center gap-1.5">
            <User className="w-3.5 h-3.5 text-evo-teal" />
            Filtrar por Comprador(a) SAP B1:
          </span>
          <select
            value={buyerFilter}
            onChange={(e) => setBuyerFilter(e.target.value)}
            className="h-9 px-3 bg-slate-50 border border-slate-300 text-xs font-bold text-evo-dark rounded-none focus:outline-none focus:border-evo-teal min-w-[240px]"
          >
            <option value="all">Todos os Compradores ({buyersList.length || orders.length})</option>
            <option value="-1">-Nenhum comprador-</option>
            {buyersList.filter((b: any) => Number(b.SalesEmployeeCode ?? b.code) !== -1).map((b: any) => {
              const bCode = b.SalesEmployeeCode ?? b.code;
              const bName = b.SalesEmployeeName || b.name || `Comprador #${bCode}`;
              const bEmail = b.Email || b.contactEmail || '';
              return (
                <option key={bCode} value={String(bCode)}>
                  {bName} {bEmail ? `(${bEmail})` : ''}
                </option>
              );
            })}
          </select>
          {buyerFilter !== 'all' && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setBuyerFilter('all')}
              className="h-8 px-2.5 text-[10px] font-black uppercase tracking-wider text-red-600 hover:bg-red-50 rounded-none"
            >
              Limpar Comprador
            </Button>
          )}
        </div>
        {isPurchaseRequestView && (
          <p className="text-[10px] font-bold text-slate-500">
            Dica: Você pode alterar o <span className="text-evo-dark font-black">Comprador</span> diretamente na coluna da Solicitação ou copiar para <span className="text-amber-700 font-black">Oferta de Compra</span>.
          </p>
        )}
      </div>

      {draftsOnly && (
        <div className="bg-amber-500/10 border border-amber-500/30 px-5 py-3 flex items-center justify-between text-xs font-bold text-amber-900 shadow-sm">
          <span className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
            Filtro ativo: Exibindo apenas <strong>Esboços de Documentos (ODRF / Drafts)</strong>. Documentos gravados na tabela padrão estão ocultados.
          </span>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => handleToggleDraftsOnly(false)}
            className="h-7 text-[10px] font-black uppercase text-amber-800 hover:bg-amber-100 rounded-none"
          >
            Ver Todos os Documentos
          </Button>
        </div>
      )}

      <Card className="evo-card border-none overflow-hidden">
        <div className="overflow-x-auto">
          <Table className="min-w-full">
            <TableHeader className="bg-evo-dark">
              <TableRow className="border-none hover:bg-transparent">
                <TableHead className="text-[10px] font-black uppercase tracking-wider text-white/70 px-4 py-3.5 whitespace-nowrap w-[110px]">Nº Documento</TableHead>
                <TableHead className="text-[10px] font-black uppercase tracking-wider text-white/70 px-4 py-3.5 whitespace-nowrap w-[105px]">Nº Esboço</TableHead>
                <TableHead className="text-[10px] font-black uppercase tracking-wider text-white/70 px-4 py-3.5 whitespace-nowrap min-w-[240px]">
                  {isPurchaseRequestView ? 'Solicitante' : 'Nome do Fornecedor'}
                </TableHead>
                <TableHead className="text-[10px] font-black uppercase tracking-wider text-white/70 px-4 py-3.5 whitespace-nowrap min-w-[220px]">Comprador(a) (SAP B1)</TableHead>
                {!isPurchaseRequestView && (
                  <TableHead className="text-[10px] font-black uppercase tracking-wider text-white/70 px-4 py-3.5 whitespace-nowrap min-w-[165px]">CNPJ</TableHead>
                )}
                <TableHead className="text-[10px] font-black uppercase tracking-wider text-white/70 px-4 py-3.5 whitespace-nowrap w-[110px]">Data do Documento</TableHead>
                <TableHead className="text-[10px] font-black uppercase tracking-wider text-white/70 px-4 py-3.5 whitespace-nowrap w-[130px]">Valor Total</TableHead>
                <TableHead className="text-[10px] font-black uppercase tracking-wider text-white/70 px-4 py-3.5 whitespace-nowrap w-[120px]">Filial</TableHead>
                <TableHead className="text-[10px] font-black uppercase tracking-wider text-white/70 px-4 py-3.5 whitespace-nowrap w-[140px]">Centro de Custos</TableHead>
                <TableHead className="text-[10px] font-black uppercase tracking-wider text-white/70 px-4 py-3.5 whitespace-nowrap w-[170px]">Condição / Forma PG</TableHead>
                <TableHead className="text-[10px] font-black uppercase tracking-wider text-white/70 px-4 py-3.5 whitespace-nowrap w-[105px]">WO</TableHead>
                <TableHead className="text-[10px] font-black uppercase tracking-wider text-white/70 px-4 py-3.5 whitespace-nowrap w-[115px]">PO</TableHead>
                <TableHead className="text-[10px] font-black uppercase tracking-wider text-white/70 px-4 py-3.5 text-right whitespace-nowrap w-[140px]">Ações</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow>
                  <TableCell colSpan={13} className="text-center py-20">
                    <p className="text-[10px] font-black uppercase tracking-[0.3em] text-evo-dark/20 animate-pulse">Estabelecendo conexão com Service Layer...</p>
                  </TableCell>
                </TableRow>
              ) : filteredOrders.map((order) => {
                const orderCnpjFormatted = getOrderCnpj(order);
                const orderPoValue = getOrderPO(order);
                const orderWoValue = getDocumentWO(order) || order.CostingCode4 || order.DocumentLines?.[0]?.CostingCode4 || 'BASE';
                const buyerInfo = resolveOrderBuyer(order);

                return (
                  <TableRow
                    key={order.DocEntry}
                    className="border-evo-bg transition-colors hover:bg-evo-teal/5 group cursor-pointer"
                    onClick={() => onViewDetails(order.DocEntry)}
                  >
                    <TableCell className="px-4 py-3.5 font-black text-xs text-evo-dark whitespace-nowrap w-[110px]">
                      {order._isDraft ? (
                        order.ConvertedDocNum ? (
                          <span className="text-emerald-700 font-black">#{order.ConvertedDocNum}</span>
                        ) : (
                          <span className="text-slate-400 font-medium italic text-[11px]">-</span>
                        )
                      ) : (
                        <div>#{order.DocNum || order.DocEntry}</div>
                      )}
                    </TableCell>
                    <TableCell className="px-4 py-3.5 whitespace-nowrap w-[105px]">
                      {order._isDraft ? (
                        <div>
                          <span className="font-black text-xs text-amber-700">#{order.DraftDocEntry || order.DocEntry}</span>
                          <span className="block mt-0.5 px-1 py-0.5 bg-amber-100 text-amber-800 border border-amber-300 text-[8px] font-black uppercase tracking-wider text-center w-fit">
                            ODRF (112)
                          </span>
                        </div>
                      ) : order.DraftEntry || order.DraftDocEntry ? (
                        <div>
                          <span className="font-bold text-xs text-slate-600">#{order.DraftEntry || order.DraftDocEntry}</span>
                          <span className="block text-[8px] font-medium text-slate-400 uppercase tracking-tighter">Origem</span>
                        </div>
                      ) : (
                        <span className="text-slate-300 font-medium text-[11px]">-</span>
                      )}
                    </TableCell>
                    <TableCell className="px-4 py-3.5 whitespace-normal min-w-[240px] max-w-[320px]">
                      <p className="text-xs font-black uppercase tracking-tight text-evo-dark leading-snug group-hover:text-evo-teal transition-colors whitespace-normal break-words">
                        {isPurchaseRequestView
                          ? sanitizeDisplayRequester([order.RequesterName, order.Requester, order.CardName], order.RequesterEmail, '-')
                          : sanitizeDisplayRequester([order.CardName, order.RequesterName], order.RequesterEmail, '-')}
                      </p>
                      <p className="text-[9px] font-bold text-evo-dark/40 tracking-wider mt-0.5">
                        {isPurchaseRequestView
                          ? (order.RequesterEmail || (isSapServiceUser(order.Requester) ? '' : (order.Requester || '')))
                          : (order.CardCode || '')}
                      </p>
                    </TableCell>
                    <TableCell
                      className="px-4 py-3.5 whitespace-nowrap min-w-[220px]"
                      onClick={(e) => {
                        if (isPurchaseRequestView) e.stopPropagation();
                      }}
                    >
                      {isPurchaseRequestView ? (
                        <div className="space-y-1">
                          <select
                            value={String(order.SalesPersonCode ?? -1)}
                            disabled={updatingBuyerDocEntry === order.DocEntry}
                            onChange={(e) => handleChangeOrderBuyer(order, Number(e.target.value))}
                            className="h-8 px-2 bg-white text-slate-900 border border-slate-300 text-[11px] font-bold rounded-none focus:outline-none focus:border-evo-teal w-full max-w-[210px] shadow-sm cursor-pointer"
                          >
                            <option value="-1" className="bg-white text-slate-900 font-bold py-1">-Nenhum comprador-</option>
                            {buyersList.filter((b: any) => Number(b.SalesEmployeeCode ?? b.code) !== -1).map((b: any) => {
                              const bCode = b.SalesEmployeeCode ?? b.code;
                              const bName = b.SalesEmployeeName || b.name || `Comprador #${bCode}`;
                              return (
                                <option key={bCode} value={String(bCode)} className="bg-white text-slate-900 font-bold py-1">
                                  {bName}
                                </option>
                              );
                            })}
                          </select>
                          {(buyerInfo.email || buyerInfo.phone) && (
                            <div className="text-[9px] font-semibold text-slate-500 leading-tight">
                              {buyerInfo.email && <p className="truncate max-w-[210px]" title={buyerInfo.email}>{buyerInfo.email}</p>}
                              {buyerInfo.phone && <p>{buyerInfo.phone}</p>}
                            </div>
                          )}
                        </div>
                      ) : (
                        <div className="space-y-0.5">
                          <p className="text-[11px] font-black uppercase text-evo-dark">{buyerInfo.name}</p>
                          {buyerInfo.email && (
                            <p className="text-[9px] font-bold text-evo-teal truncate max-w-[200px]" title={buyerInfo.email}>
                              {buyerInfo.email}
                            </p>
                          )}
                          {buyerInfo.phone && (
                            <p className="text-[9px] font-semibold text-slate-500">{buyerInfo.phone}</p>
                          )}
                        </div>
                      )}
                    </TableCell>
                    {!isPurchaseRequestView && (
                      <TableCell className="px-4 py-3.5 font-mono text-[11px] font-bold text-slate-700 whitespace-nowrap min-w-[165px]">
                        <span className="px-2 py-1 bg-slate-100 border border-slate-200 text-slate-800 rounded-none inline-block">
                          {orderCnpjFormatted}
                        </span>
                      </TableCell>
                    )}
                    <TableCell className="px-4 py-3.5 text-xs font-bold text-slate-700 whitespace-nowrap w-[105px]">
                      {order.DocDate ? new Date(order.DocDate).toLocaleDateString('pt-BR') : '-'}
                    </TableCell>
                    <TableCell className="px-4 py-3.5 font-black text-sm text-evo-dark tracking-tight whitespace-nowrap w-[125px]">
                      {order.DocCurrency && order.DocCurrency !== 'R$' && order.DocCurrency !== 'BRL' ? order.DocCurrency : 'R$'}{' '}
                      {(() => {
                        const headerTotal = Number(order.DocTotal || 0);
                        if (headerTotal > 0) return headerTotal.toLocaleString('pt-BR', { minimumFractionDigits: 2 });
                        if (Array.isArray(order.DocumentLines) && order.DocumentLines.length > 0) {
                          const linesSum = order.DocumentLines.reduce((acc: number, l: any) => {
                            const lt = Number(l.LineTotal ?? l.RowTotal ?? 0);
                            if (lt > 0) return acc + lt;
                            const qty = Number(l.Quantity || 0);
                            const prc = Number(l.Price ?? l.UnitPrice ?? l.PriceAfterVAT ?? 0);
                            return acc + (qty * prc);
                          }, 0);
                          if (linesSum > 0) return linesSum.toLocaleString('pt-BR', { minimumFractionDigits: 2 });
                        }
                        return headerTotal.toLocaleString('pt-BR', { minimumFractionDigits: 2 });
                      })()}
                    </TableCell>
                    <TableCell className="px-4 py-3.5 text-xs font-bold text-slate-700 whitespace-nowrap w-[115px]">
                      <Badge variant="outline" className="rounded-none border-slate-300 font-bold text-[10px] uppercase px-2 py-0.5 bg-slate-50">
                        {order.BPLName || (order.BPL_IDAssignedToInvoice ? `Filial ${order.BPL_IDAssignedToInvoice}` : (order.BPLID ? `Filial ${order.BPLID}` : 'Matriz'))}
                      </Badge>
                    </TableCell>
                    <TableCell className="px-4 py-3.5 whitespace-nowrap w-[140px]">
                      <div className="flex flex-col gap-1">
                        <div className="flex items-center gap-1.5">
                          <span className="text-[9px] font-black uppercase tracking-wider text-slate-400">Depto:</span>
                          <span className="text-[10px] font-bold text-slate-800 bg-slate-100 px-1.5 py-0.5 border border-slate-200">
                            {order.CostingCode3 || order.DocumentLines?.[0]?.CostingCode3 || order.CostingCode || order.DocumentLines?.[0]?.CostingCode || 'QC'}
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <span className="text-[9px] font-black uppercase tracking-wider text-evo-teal/70">Proj:</span>
                          <span className="text-[10px] font-black text-evo-teal bg-evo-teal/10 px-1.5 py-0.5 border border-evo-teal/20 uppercase">
                            {orderWoValue}
                          </span>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="px-4 py-3.5 whitespace-nowrap w-[170px]">
                      <p className="text-[11px] font-bold text-slate-800 leading-tight">
                        {order.PaymentGroupCode || order.GroupNumber ? `Cond: ${order.PaymentGroupCode || order.GroupNumber}` : '--'}
                      </p>
                      <p className="text-[10px] font-semibold text-slate-500 uppercase tracking-tight mt-0.5 truncate max-w-[160px]" title={order.PaymentMethod || order.PeyMethod || order.U_FormaPG || 'P-TRF-ITA-43410'}>
                        {order.PaymentMethod || order.PeyMethod || order.U_FormaPG || 'P-TRF-ITA-43410'}
                      </p>
                    </TableCell>
                    <TableCell className="px-4 py-3.5 whitespace-nowrap w-[105px]">
                      <span className="text-[10px] font-black text-evo-teal bg-evo-teal/10 px-2 py-1 border border-evo-teal/20 uppercase font-mono">
                        {orderWoValue}
                      </span>
                    </TableCell>
                    <TableCell className="px-4 py-3.5 whitespace-nowrap w-[115px]">
                      <span className="text-xs font-mono font-bold text-slate-700">
                        {orderPoValue}
                      </span>
                    </TableCell>
                    <TableCell className="px-4 py-3.5 text-right whitespace-nowrap w-[180px]">
                      <div className="flex items-center justify-end gap-1.5">
                        {(order._isDraft || (order.DocumentStatus !== 'bost_Close' && order.Cancelled !== 'tYES')) && (
                          <Button
                            variant="ghost"
                            size="icon"
                            disabled={isOpeningEdit}
                            className="h-9 w-9 text-blue-600 hover:bg-blue-600 hover:text-white transition-all rounded-none border border-blue-200 bg-blue-50/50"
                            title={order._isDraft ? "Editar Esboço ODRF (ObjType 112)" : "Editar Documento no SAP"}
                            onClick={(e) => {
                              e.stopPropagation();
                              handleOpenEdit(order);
                            }}
                          >
                            <Edit className="w-4 h-4" />
                          </Button>
                        )}
                        {isPurchaseRequestView && onCopyToQuotation && (
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-9 w-9 text-amber-600 hover:bg-amber-600 hover:text-white transition-all rounded-none border border-amber-200 bg-amber-50/60"
                            title="Copiar Solicitação para Oferta de Compra (Cotação)"
                            onClick={(e) => {
                              e.stopPropagation();
                              onCopyToQuotation(order);
                            }}
                          >
                            <Copy className="w-4 h-4" />
                          </Button>
                        )}
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-9 w-9 text-indigo-600 hover:bg-indigo-600 hover:text-white transition-all rounded-none border border-indigo-200 bg-indigo-50/50"
                          title="Mapa de Relação (Documento Base / Destino)"
                          onClick={(e) => {
                            e.stopPropagation();
                            setMapDoc(order);
                          }}
                        >
                          <GitBranch className="w-4 h-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-9 w-9 text-evo-teal hover:bg-evo-teal hover:text-white transition-all rounded-none border border-evo-bg"
                          title="Visualizar Layout em PDF"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleOpenPrintModal(order);
                          }}
                        >
                          <Printer className="w-4 h-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-9 w-9 text-rose-600 hover:bg-rose-600 hover:text-white transition-all rounded-none border border-rose-200 bg-rose-50/40"
                          title={order._isDraft ? "Excluir/Cancelar Esboço ODRF (ObjType 112)" : "Cancelar Documento no SAP"}
                          onClick={(e) => {
                            e.stopPropagation();
                            handleCancelOrDeleteOrder(order);
                          }}
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-9 w-9 text-evo-dark opacity-40 group-hover:opacity-100 group-hover:text-evo-teal group-hover:bg-evo-teal/10 transition-all rounded-none"
                          onClick={(e) => {
                            e.stopPropagation();
                            onViewDetails(order.DocEntry);
                          }}
                          title="Ver Detalhes"
                        >
                          <ChevronRight className="w-5 h-5" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })}
              {!isLoading && filteredOrders.length === 0 && (
                <TableRow>
                  <TableCell colSpan={13} className="text-center py-20 text-[10px] font-black uppercase tracking-widest text-evo-dark/20 italic">
                    Nenhum registro localizado sob os critérios informados.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>

        {/* Pagination bar */}
        <div className="p-4 bg-white border-t border-evo-bg flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-4 text-xs font-bold text-evo-dark/60">
            <span>Página {page + 1} ({orders.length} registros nesta página)</span>
            <div className="flex items-center gap-2">
              <span className="text-[10px] uppercase font-black tracking-widest text-evo-dark/40">Exibir:</span>
              <select
                value={pageSize}
                onChange={(e) => handlePageSizeChange(Number(e.target.value))}
                className="border border-evo-bg bg-white px-2 py-1 text-xs font-bold rounded-none focus:outline-none"
              >
                <option value={20}>20 por página</option>
                <option value={50}>50 por página</option>
                <option value={100}>100 por página</option>
              </select>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => handlePageChange(0)}
              disabled={page === 0 || isLoading}
              className="rounded-none h-9 px-3 text-[10px] uppercase font-black tracking-widest"
              title="Primeira Página"
            >
              <ChevronsLeft className="w-3.5 h-3.5" />
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => handlePageChange(page - 1)}
              disabled={page === 0 || isLoading}
              className="rounded-none h-9 px-4 text-[10px] uppercase font-black tracking-widest flex items-center gap-1"
            >
              <ChevronLeft className="w-3.5 h-3.5" /> Anterior
            </Button>
            <span className="px-3 py-1 bg-evo-dark text-white text-xs font-black min-w-[32px] text-center">
              {page + 1}
            </span>
            <Button
              variant="outline"
              size="sm"
              onClick={() => handlePageChange(page + 1)}
              disabled={!hasMore || orders.length < pageSize || isLoading}
              className="rounded-none h-9 px-4 text-[10px] uppercase font-black tracking-widest flex items-center gap-1"
            >
              Próxima <ChevronRight className="w-3.5 h-3.5" />
            </Button>
          </div>
        </div>
      </Card>
      {/* Purchase Order Print Layout Modal in List View */}
      <PurchaseOrderPrintModal
        isOpen={isPrintModalOpen}
        onClose={() => setIsPrintModalOpen(false)}
        order={orderForPrint}
        userEmail={userEmail}
      />
      {mapDoc && (
        <RelationshipMapModal
          doc={mapDoc}
          currentTypeHint={currentTypeHint}
          onClose={() => setMapDoc(null)}
        />
      )}
    </motion.div>
  );
}

function ApprovalsView() {
  const [allRequests, setAllRequests] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('W'); // W = Pending
  const [isActionLoading, setIsActionLoading] = useState(false);
  const [remarks, setRemarks] = useState('');

  const getObjectTypeName = (type: string | number) => {
    const types: Record<string, string> = {
      '13': 'Nota Fiscal de Saída',
      '14': 'Devolução de Nota Fiscal de Saída',
      '15': 'Entrega',
      '16': 'Devolução de Mercadorias',
      '17': 'Pedido de Venda',
      '1470000113': 'Solicitação de compra (OPRQ - 1470000113)',
      '540000006': 'Oferta de compra / Cotação (OPQT - 540000006)',
      '22': 'Pedido de compra (OPOR - 22)',
      '20': 'Recebimento de mercadorias (OPDN - 20)',
      '21': 'Devolução de mercadorias (ORPD - 21)',
      '18': 'Nota fiscal de entrada (OPCH - 18)',
      '19': 'Dev. nota fiscal de entrada (ORPC - 19)',
      '204': 'Solicitação de adiantamento / Adiantamento p/ fornecedor (ODPO - 204)',
      '69': 'Despesas de importação (OIPF - 69)',
      '112': 'Esboço de documento (ODRF - 112)',
      '23': 'Cotação de Venda'
    };
    return types[String(type)] || `Tipo ${type}`;
  };

  useEffect(() => {
    fetchRequests();
  }, []);

  const fetchRequests = async () => {
    setIsLoading(true);
    try {
      // Fetch all requests to calculate stats correctly
      const data = await sapService.getApprovalRequests();
      console.log('Approval Requests Data:', data);
      setAllRequests(data || []);
    } catch (error) {
      toast.error('Erro ao carregar solicitações de aprovação.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleAction = async (code: number, status: 'ardApproved' | 'ardNotApproved') => {
    setIsActionLoading(true);
    try {
      await sapService.updateApprovalRequest(code, status, remarks || (status === 'ardApproved' ? 'Aprovado via Portal' : 'Recusado via Portal'));
      toast.success(status === 'ardApproved' ? 'Solicitação aprovada!' : 'Solicitação recusada.');
      setRemarks('');
      fetchRequests();
    } catch (error: any) {
      toast.error(error.response?.data?.error?.message?.value || 'Erro ao processar ação.');
    } finally {
      setIsActionLoading(false);
    }
  };

  const isStatus = (reqStatus: any, target: 'W' | 'Y' | 'N') => {
    if (!reqStatus) return false;
    const s = String(reqStatus);
    // W = Pending, Y = Approved, N = Rejected
    // Supporting various SAP status formats (W/Y/N, ard..., ars...)
    if (target === 'W') return s === 'W' || s === 'ardPending' || s === 'arsPending';
    if (target === 'Y') return s === 'Y' || s === 'ardApproved' || s === 'arsApproved' || s === 'P';
    if (target === 'N') return s === 'N' || s === 'ardNotApproved' || s === 'arsNotApproved';
    return false;
  };

  const stats = {
    pending: allRequests.filter(r => isStatus(r.Status, 'W')).length,
    approved: allRequests.filter(r => isStatus(r.Status, 'Y')).length,
    rejected: allRequests.filter(r => isStatus(r.Status, 'N')).length,
  };

  const filteredRequests = allRequests.filter(r => isStatus(r.Status, activeTab as any));

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, x: -20 }}
      className="space-y-10 max-w-6xl mx-auto"
    >
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tighter text-evo-dark uppercase">Centro de Aprovações</h1>
          <div className="h-1 w-12 bg-evo-teal rounded-full my-2" />
          <p className="text-xs font-bold uppercase tracking-widest text-evo-dark/40">Workflow de decisões estratégicas</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        <Card className="evo-card border-none relative overflow-hidden">
          <div className="absolute top-0 left-0 w-1 h-full bg-amber-500" />
          <CardHeader className="pb-2">
            <CardTitle className="text-[10px] font-black uppercase tracking-[0.2em] text-evo-dark/40">Pendentes</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-black text-amber-600 tracking-tighter">{stats.pending}</div>
            <p className="text-[9px] font-bold uppercase tracking-widest text-evo-dark/20 mt-1">Aguardando definição</p>
          </CardContent>
        </Card>
        <Card className="evo-card border-none relative overflow-hidden">
          <div className="absolute top-0 left-0 w-1 h-full bg-evo-teal" />
          <CardHeader className="pb-2">
            <CardTitle className="text-[10px] font-black uppercase tracking-[0.2em] text-evo-dark/40">Aprovadas</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-black text-evo-teal tracking-tighter">{stats.approved}</div>
            <p className="text-[9px] font-bold uppercase tracking-widest text-evo-dark/20 mt-1">Total de liberações</p>
          </CardContent>
        </Card>
        <Card className="evo-card border-none relative overflow-hidden">
          <div className="absolute top-0 left-0 w-1 h-full bg-evo-dark opacity-20" />
          <CardHeader className="pb-2">
            <CardTitle className="text-[10px] font-black uppercase tracking-[0.2em] text-evo-dark/40">Recusadas</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-black text-evo-dark tracking-tighter opacity-40">{stats.rejected}</div>
            <p className="text-[9px] font-bold uppercase tracking-widest text-evo-dark/20 mt-1">Operações canceladas</p>
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="W" onValueChange={setActiveTab} className="w-full">
        <TabsList className="bg-evo-bg rounded-none p-1 h-auto mb-6">
          <TabsTrigger value="W" className="rounded-none px-8 py-3 text-[10px] font-black uppercase tracking-widest data-[state=active]:bg-evo-dark data-[state=active]:text-white transition-all">Pendentes</TabsTrigger>
          <TabsTrigger value="Y" className="rounded-none px-8 py-3 text-[10px] font-black uppercase tracking-widest data-[state=active]:bg-evo-dark data-[state=active]:text-white transition-all">Aprovadas</TabsTrigger>
          <TabsTrigger value="N" className="rounded-none px-8 py-3 text-[10px] font-black uppercase tracking-widest data-[state=active]:bg-evo-dark data-[state=active]:text-white transition-all">Recusadas</TabsTrigger>
        </TabsList>

        <Card className="evo-card border-none overflow-hidden">
          <Table>
            <TableHeader className="bg-evo-dark">
              <TableRow className="border-none hover:bg-transparent">
                <TableHead className="text-[9px] font-black uppercase tracking-[0.2em] text-white/50 px-6">ID Workflow</TableHead>
                <TableHead className="text-[9px] font-black uppercase tracking-[0.2em] text-white/50 px-6">Documento Origem</TableHead>
                <TableHead className="text-[9px] font-black uppercase tracking-[0.2em] text-white/50 px-6">Data Solicitação</TableHead>
                <TableHead className="text-[9px] font-black uppercase tracking-[0.2em] text-white/50 px-6">Contexto</TableHead>
                <TableHead className="text-[9px] font-black uppercase tracking-[0.2em] text-white/50 px-6">Comentários</TableHead>
                {activeTab === 'W' && <TableHead className="text-[9px] font-black uppercase tracking-[0.2em] text-white/50 px-6 text-right px-8">Ações Decisórias</TableHead>}
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-center py-20 text-[10px] font-black uppercase tracking-widest text-evo-dark/20 animate-pulse">Carregando fila de processos...</TableCell>
                </TableRow>
              ) : filteredRequests.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-center py-20 text-[10px] font-black uppercase tracking-widest text-evo-dark/20 italic">Fila de trabalho vazia.</TableCell>
                </TableRow>
              ) : filteredRequests.map((req) => (
                <TableRow key={req.Code} className="border-evo-bg hover:bg-evo-teal/5 transition-colors group">
                  <TableCell className="px-6 py-5 font-black text-xs text-evo-dark">#{req.Code}</TableCell>
                  <TableCell className="px-6 py-5">
                    <div className="flex flex-col">
                      <span className="text-[10px] font-black uppercase tracking-tight text-evo-dark">{getObjectTypeName(req.ObjectType)}</span>
                      <span className="text-[9px] font-bold text-evo-teal/60 tracking-widest">Doc: {req.DocNum || req.DraftEntry || req.DocEntry}</span>
                    </div>
                  </TableCell>
                  <TableCell className="px-6 py-5 text-[10px] font-bold uppercase text-evo-dark/60 tracking-wider">
                    {new Date(req.CreationDate).toLocaleDateString('pt-BR')}
                  </TableCell>
                  <TableCell className="px-6 py-5">
                    <p className="text-[10px] font-bold text-evo-dark/60">{req.DraftEntry ? `Rascunho: ${req.DraftEntry}` : '-'}</p>
                  </TableCell>
                  <TableCell className="px-6 py-5 max-w-xs truncate text-[10px] font-bold text-evo-dark/40 italic">
                    {req.Remarks || '-'}
                  </TableCell>
                  {activeTab === 'W' && (
                    <TableCell className="px-6 py-5 text-right">
                      <Sheet>
                        <SheetTrigger render={
                          <Button variant="outline" size="sm" className="h-9 rounded-none border-evo-bg uppercase text-[9px] font-black tracking-widest text-evo-teal hover:bg-evo-teal hover:text-white transition-all px-4">
                            Decidir
                          </Button>
                        } />
                        <SheetContent className="rounded-none sm:max-w-md">
                          <SheetHeader>
                            <SheetTitle className="uppercase tracking-tight font-black">Decisão de Workflow</SheetTitle>
                            <SheetDescription className="text-[10px] uppercase tracking-widest">Protocolo #{req.Code} - {getObjectTypeName(req.ObjectType)}</SheetDescription>
                          </SheetHeader>
                          <div className="space-y-8 py-10">
                            <div className="space-y-3">
                              <Label className="text-[10px] font-black uppercase tracking-widest text-evo-dark/60 ml-1">Observações do Parecer</Label>
                              <textarea
                                className="w-full min-h-[160px] p-5 bg-evo-bg/50 border border-evo-bg focus:border-evo-teal focus:ring-0 text-xs font-bold transition-all outline-none rounded-none placeholder:text-evo-dark/20"
                                placeholder="Descreva formalmente o motivo da sua decisão..."
                                value={remarks}
                                onChange={(e) => setRemarks(e.target.value)}
                              />
                            </div>
                            <div className="flex flex-col gap-4">
                              <Button
                                className="h-14 bg-evo-teal hover:bg-evo-teal-dark rounded-none uppercase text-[11px] font-black tracking-widest text-white transition-all shadow-xl"
                                onClick={() => handleAction(req.Code, 'ardApproved')}
                                disabled={isActionLoading}
                              >
                                {isActionLoading ? 'Sincronizando...' : 'Aprovar Documento'}
                              </Button>
                              <Button
                                variant="outline"
                                className="h-14 border-evo-bg hover:bg-rose-50 hover:text-rose-600 rounded-none uppercase text-[11px] font-black tracking-widest text-evo-dark/40 transition-all"
                                onClick={() => handleAction(req.Code, 'ardNotApproved')}
                                disabled={isActionLoading}
                              >
                                {isActionLoading ? 'Sincronizando...' : 'Recusar Operação'}
                              </Button>
                            </div>
                          </div>
                        </SheetContent>
                      </Sheet>
                    </TableCell>
                  )}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>
      </Tabs>
    </motion.div>
  );
}

function QualityView() {
  const [records, setRecords] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitLoading, setIsSubmitLoading] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isSupplierModalOpen, setIsSupplierModalOpen] = useState(false);
  const [selectedSupplier, setSelectedSupplier] = useState<{
    cardCode: string;
    cardName: string;
    federalTaxId?: string;
  } | null>(null);

  // Supplier receipts (last 20)
  const [receipts, setReceipts] = useState<any[]>([]);
  const [isLoadingReceipts, setIsLoadingReceipts] = useState(false);
  const [expandedReceiptDocEntry, setExpandedReceiptDocEntry] = useState<number | null>(null);

  const [formData, setFormData] = useState({
    DocEntry: null as number | null,
    DocNum: null as number | null,
    CardCode: '',
    CardName: '',
    U_Atendimento: 0,
    U_Prazo: 0,
    U_Quantidade: 0,
    U_Documentacao: 0,
    U_Qualidade: 0,
    U_Status: 'AT',
    U_Leg: '1',
    U_Aviso_IPF: '',
    U_IPF: 0
  });

  const ipfValue = (Number(formData.U_Atendimento) || 0) +
    (Number(formData.U_Prazo) || 0) +
    (Number(formData.U_Quantidade) || 0) +
    (Number(formData.U_Documentacao) || 0) +
    (Number(formData.U_Qualidade) || 0);

  useEffect(() => {
    fetchRecords();
  }, []);

  const fetchRecords = async () => {
    setIsLoading(true);
    try {
      const data = await sapService.getQualityRecords();
      setRecords(data || []);
    } catch (error) {
      toast.error('Erro ao carregar registros de qualidade.');
    } finally {
      setIsLoading(false);
    }
  };

  const loadSupplierReceipts = async (cardCode: string) => {
    if (!cardCode) {
      setReceipts([]);
      return;
    }
    setIsLoadingReceipts(true);
    try {
      const data = await sapService.getSupplierReceipts(cardCode);
      setReceipts(data || []);
    } catch (error) {
      console.warn('Erro ao carregar recebimentos do fornecedor:', error);
      toast.error('Erro ao carregar recebimentos do fornecedor.');
      setReceipts([]);
    } finally {
      setIsLoadingReceipts(false);
    }
  };

  const handleOpenNewEvaluation = () => {
    setSelectedSupplier(null);
    setReceipts([]);
    setExpandedReceiptDocEntry(null);
    setFormData({
      DocEntry: null,
      DocNum: null,
      CardCode: '',
      CardName: '',
      U_Atendimento: 0,
      U_Prazo: 0,
      U_Quantidade: 0,
      U_Documentacao: 0,
      U_Qualidade: 0,
      U_Status: 'AT',
      U_Leg: '1',
      U_Aviso_IPF: '',
      U_IPF: 0
    });
    setIsModalOpen(true);
  };

  const handleOpenEvaluateRecord = (rec: any) => {
    const supp = {
      cardCode: rec.CardCode || '',
      cardName: rec.CardName || '',
      federalTaxId: rec.FederalTaxID || ''
    };
    setSelectedSupplier(supp);
    setExpandedReceiptDocEntry(null);
    setFormData({
      DocEntry: rec.DocEntry || null,
      DocNum: rec.DocNum || null,
      CardCode: rec.CardCode || '',
      CardName: rec.CardName || '',
      U_Atendimento: Number(rec.U_Atendimento) || 0,
      U_Prazo: Number(rec.U_Prazo) || 0,
      U_Quantidade: Number(rec.U_Quantidade) || 0,
      U_Documentacao: Number(rec.U_Documentacao) || 0,
      U_Qualidade: Number(rec.U_Qualidade) || 0,
      U_Status: rec.U_Status || 'AT',
      U_Leg: rec.U_Leg || '1',
      U_Aviso_IPF: rec.U_Aviso_IPF || '',
      U_IPF: Number(rec.U_IPF) || 0
    });
    if (supp.cardCode) {
      loadSupplierReceipts(supp.cardCode);
    }
    setIsModalOpen(true);
  };

  const handleSelectSupplier = (supplier: { cardCode: string; cardName: string; federalTaxId: string }) => {
    setSelectedSupplier(supplier);
    setFormData(prev => ({
      ...prev,
      CardCode: supplier.cardCode,
      CardName: supplier.cardName
    }));
    setIsSupplierModalOpen(false);
    loadSupplierReceipts(supplier.cardCode);
  };

  const toggleReceiptExpand = (docEntry: number) => {
    setExpandedReceiptDocEntry(prev => prev === docEntry ? null : docEntry);
  };

  const handleSelectReceiptForEvaluation = (rcp: any) => {
    setFormData(prev => ({
      ...prev,
      DocEntry: rcp.DocEntry,
      DocNum: rcp.DocNum,
      CardCode: rcp.CardCode || prev.CardCode,
      CardName: rcp.CardName || prev.CardName,
      U_Atendimento: rcp.U_Atendimento !== undefined && rcp.U_Atendimento !== null ? Number(rcp.U_Atendimento) : prev.U_Atendimento,
      U_Prazo: rcp.U_Prazo !== undefined && rcp.U_Prazo !== null ? Number(rcp.U_Prazo) : prev.U_Prazo,
      U_Quantidade: rcp.U_Quantidade !== undefined && rcp.U_Quantidade !== null ? Number(rcp.U_Quantidade) : prev.U_Quantidade,
      U_Documentacao: rcp.U_Documentacao !== undefined && rcp.U_Documentacao !== null ? Number(rcp.U_Documentacao) : prev.U_Documentacao,
      U_Qualidade: rcp.U_Qualidade !== undefined && rcp.U_Qualidade !== null ? Number(rcp.U_Qualidade) : prev.U_Qualidade,
      U_Status: rcp.U_Status || prev.U_Status,
      U_Aviso_IPF: rcp.U_Aviso_IPF || prev.U_Aviso_IPF
    }));
    toast.success(`Recebimento #${rcp.DocNum || rcp.DocEntry} vinculado à avaliação!`);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.CardCode && !selectedSupplier?.cardCode) {
      toast.error('Selecione um fornecedor para registrar a avaliação.');
      return;
    }
    setIsSubmitLoading(true);
    try {
      await sapService.createQualityRecord({
        ...formData,
        CardCode: selectedSupplier?.cardCode || formData.CardCode,
        CardName: selectedSupplier?.cardName || formData.CardName,
        U_IPF: ipfValue,
        U_Aviso_IPF: ipfValue < 10 ? 'Fornecedor Crítico' : 'Desempenho Adequado'
      });
      toast.success('Avaliação de qualidade registrada com sucesso!');
      setIsModalOpen(false);
      fetchRecords();
    } catch (error) {
      toast.error('Erro ao salvar avaliação.');
    } finally {
      setIsSubmitLoading(false);
    }
  };

  const formatDate = (dateStr: string | null | undefined) => {
    if (!dateStr) return '-';
    try {
      const d = new Date(dateStr);
      if (isNaN(d.getTime())) return String(dateStr);
      return d.toLocaleDateString('pt-BR');
    } catch {
      return String(dateStr);
    }
  };

  const formatCurrency = (val: number | null | undefined) => {
    return `R$ ${(Number(val) || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-10"
    >
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tighter text-evo-dark uppercase">Controle de Qualidade</h1>
          <div className="h-1 w-12 bg-evo-teal rounded-full my-2" />
          <p className="text-xs font-bold uppercase tracking-widest text-evo-dark/40">Avaliação de Performance de Fornecedores (IPF)</p>
        </div>

        <Button onClick={handleOpenNewEvaluation} className="evo-button-primary shadow-xl">
          <Plus className="w-4 h-4 mr-1.5" />
          Nova Avaliação
        </Button>
      </div>

      {/* Modal de Avaliação de Qualidade */}
      <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
        <DialogContent className="max-w-4xl max-h-[92vh] overflow-y-auto rounded-none p-6 space-y-6">
          <DialogHeader>
            <DialogTitle className="uppercase tracking-tight font-black text-lg">Registro de Qualidade (QLT_QLDADE)</DialogTitle>
            <CardDescription className="text-[10px] uppercase tracking-widest text-evo-dark/60">
              Insira as pontuações para cálculo do IPF e consulte os últimos recebimentos
            </CardDescription>
          </DialogHeader>

          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Bloco do Fornecedor */}
            <div className="space-y-2">
              <Label className="text-[10px] font-black uppercase tracking-widest text-evo-dark/70">
                Fornecedor
              </Label>
              {selectedSupplier ? (
                <div className="flex items-center justify-between p-3.5 bg-evo-dark/5 border border-evo-bg">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-evo-teal/10 border border-evo-teal/30 flex items-center justify-center text-evo-teal">
                      <Building2 className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-black text-evo-dark">{selectedSupplier.cardName}</span>
                        <Badge className="bg-evo-dark text-white rounded-none text-[9px] font-mono font-bold px-1.5 py-0.5">
                          {selectedSupplier.cardCode}
                        </Badge>
                      </div>
                      {selectedSupplier.federalTaxId && (
                        <p className="text-[10px] font-mono text-evo-dark/50">CNPJ: {selectedSupplier.federalTaxId}</p>
                      )}
                    </div>
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setIsSupplierModalOpen(true)}
                    className="rounded-none text-[10px] font-bold uppercase tracking-wider h-8"
                  >
                    Alterar Fornecedor
                  </Button>
                </div>
              ) : (
                <div className="flex items-center justify-between p-4 border border-dashed border-evo-bg bg-evo-bg/20">
                  <div className="flex items-center gap-2 text-evo-dark/50">
                    <Building2 className="w-4 h-4" />
                    <span className="text-xs font-bold uppercase tracking-wide">Nenhum fornecedor selecionado</span>
                  </div>
                  <Button
                    type="button"
                    onClick={() => setIsSupplierModalOpen(true)}
                    className="evo-button-primary rounded-none text-[10px] font-bold uppercase tracking-wider h-8"
                  >
                    <Search className="w-3.5 h-3.5 mr-1" />
                    Selecionar Fornecedor
                  </Button>
                </div>
              )}
            </div>

            {/* Inputs de Pontuações */}
            <div className="grid grid-cols-2 gap-4 md:gap-6">
              <div className="space-y-1.5">
                <Label className="text-[10px] font-bold uppercase tracking-widest">Atendimento (0 a 2)</Label>
                <Input
                  type="number" min="0" max="2"
                  value={formData.U_Atendimento}
                  onChange={e => setFormData({ ...formData, U_Atendimento: parseInt(e.target.value) || 0 })}
                  className="rounded-none h-10 border-evo-bg"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-[10px] font-bold uppercase tracking-widest">Prazo (0 a 4)</Label>
                <Input
                  type="number" min="0" max="4"
                  value={formData.U_Prazo}
                  onChange={e => setFormData({ ...formData, U_Prazo: parseInt(e.target.value) || 0 })}
                  className="rounded-none h-10 border-evo-bg"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-[10px] font-bold uppercase tracking-widest">Quantidade (0 a 4)</Label>
                <Input
                  type="number" min="0" max="4"
                  value={formData.U_Quantidade}
                  onChange={e => setFormData({ ...formData, U_Quantidade: parseInt(e.target.value) || 0 })}
                  className="rounded-none h-10 border-evo-bg"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-[10px] font-bold uppercase tracking-widest">Documentação (0 a 4)</Label>
                <Input
                  type="number" min="0" max="4"
                  value={formData.U_Documentacao}
                  onChange={e => setFormData({ ...formData, U_Documentacao: parseInt(e.target.value) || 0 })}
                  className="rounded-none h-10 border-evo-bg"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-[10px] font-bold uppercase tracking-widest">Qualidade (0 a 8)</Label>
                <Input
                  type="number" min="0" max="8"
                  value={formData.U_Qualidade}
                  onChange={e => setFormData({ ...formData, U_Qualidade: parseInt(e.target.value) || 0 })}
                  className="rounded-none h-10 border-evo-bg"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-[10px] font-bold uppercase tracking-widest">Legenda</Label>
                <Select value={formData.U_Leg} onValueChange={val => setFormData({ ...formData, U_Leg: val })}>
                  <SelectTrigger className="h-10 rounded-none border-evo-bg">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="rounded-none">
                    <SelectItem value="1">Excelente (1)</SelectItem>
                    <SelectItem value="2">Bom (2)</SelectItem>
                    <SelectItem value="3">Ruim (3)</SelectItem>
                    <SelectItem value="4">Péssimo (4)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5 col-span-2">
                <Label className="text-[10px] font-bold uppercase tracking-widest">Status da Avaliação</Label>
                <Select value={formData.U_Status} onValueChange={val => setFormData({ ...formData, U_Status: val })}>
                  <SelectTrigger className="h-10 rounded-none border-evo-bg">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="rounded-none">
                    <SelectItem value="AT">Atenção (AT)</SelectItem>
                    <SelectItem value="OK">Conforme (OK)</SelectItem>
                    <SelectItem value="RE">Reprovado (RE)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Caixa IPF Calculado */}
            <div className="p-5 bg-evo-dark text-white rounded-none flex items-center justify-between">
              <div>
                <p className="text-[10px] font-black uppercase tracking-[0.2em] text-white/40">IPF Calculado</p>
                <h3 className="text-3xl font-black tracking-tighter">{ipfValue.toFixed(2)}</h3>
              </div>
              {ipfValue < 10 ? (
                <div className="flex items-center gap-2 text-rose-400">
                  <AlertCircle className="w-5 h-5" />
                  <span className="text-[10px] font-black uppercase tracking-[0.1em]">Fornecedor Crítico</span>
                </div>
              ) : (
                <div className="flex items-center gap-2 text-emerald-400">
                  <CheckCircle className="w-5 h-5" />
                  <span className="text-[10px] font-black uppercase tracking-[0.1em]">Desempenho Adequado</span>
                </div>
              )}
            </div>

            {/* ABAIXO DO IPF CALCULADO: GRID COM A LISTA DOS ÚLTIMOS 20 RECEBIMENTOS */}
            <div className="space-y-3 pt-2 border-t border-evo-bg">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="text-xs font-black uppercase tracking-wider text-evo-dark flex items-center gap-2">
                    <Package className="w-4 h-4 text-evo-teal" />
                    Últimos 20 Recebimentos do Fornecedor
                  </h4>
                  <p className="text-[10px] text-evo-dark/50 font-medium">
                    Clique em um recebimento para detalhar os itens (código, descrição, quantidade e valor unitário)
                  </p>
                </div>
                {selectedSupplier && receipts.length > 0 && (
                  <Badge variant="outline" className="rounded-none text-[9px] font-bold text-evo-dark/60">
                    {receipts.length} {receipts.length === 1 ? 'recebimento' : 'recebimentos'}
                  </Badge>
                )}
              </div>

              {isLoadingReceipts ? (
                <div className="p-8 text-center text-xs text-evo-dark/40 font-bold uppercase tracking-widest flex items-center justify-center gap-2 border border-evo-bg">
                  <Loader2 className="w-4 h-4 animate-spin text-evo-teal" />
                  Consultando recebimentos no SAP...
                </div>
              ) : !selectedSupplier ? (
                <div className="p-6 border border-dashed border-evo-bg text-center text-xs text-evo-dark/40 font-bold uppercase tracking-wider">
                  Selecione um fornecedor acima para visualizar os últimos 20 recebimentos
                </div>
              ) : receipts.length === 0 ? (
                <div className="p-6 border border-dashed border-evo-bg text-center text-xs text-evo-dark/40 font-bold uppercase tracking-wider">
                  Nenhum recebimento de mercadorias encontrado para este fornecedor no SAP
                </div>
              ) : (
                <div className="border border-evo-bg rounded-none overflow-hidden max-h-72 overflow-y-auto">
                  <Table>
                    <TableHeader className="bg-evo-dark/5 sticky top-0 z-10 backdrop-blur">
                      <TableRow className="border-b border-evo-bg">
                        <TableHead className="text-[9px] font-black uppercase tracking-wider text-evo-dark/60 py-2">Nº do Documento</TableHead>
                        <TableHead className="text-[9px] font-black uppercase tracking-wider text-evo-dark/60 py-2">Data do Documento</TableHead>
                        <TableHead className="text-[9px] font-black uppercase tracking-wider text-evo-dark/60 py-2">Valor Total</TableHead>
                        <TableHead className="text-[9px] font-black uppercase tracking-wider text-evo-dark/60 py-2 text-right">Ação</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {receipts.map((rcp) => {
                        const isExpanded = expandedReceiptDocEntry === rcp.DocEntry;
                        const isSelectedDoc = formData.DocEntry === rcp.DocEntry;
                        return (
                          <React.Fragment key={rcp.DocEntry}>
                            <TableRow
                              className={`cursor-pointer transition-colors hover:bg-evo-teal/5 ${isExpanded ? 'bg-evo-teal/10 font-bold' : ''} ${isSelectedDoc ? 'border-l-4 border-l-evo-teal' : ''}`}
                              onClick={() => toggleReceiptExpand(rcp.DocEntry)}
                            >
                              <TableCell className="text-xs font-bold py-2.5">
                                <div className="flex items-center gap-1.5">
                                  {isExpanded ? (
                                    <ChevronDown className="w-3.5 h-3.5 text-evo-teal" />
                                  ) : (
                                    <ChevronRight className="w-3.5 h-3.5 text-evo-dark/40" />
                                  )}
                                  <span>#{rcp.DocNum || rcp.DocEntry}</span>
                                  {isSelectedDoc && (
                                    <Badge className="bg-evo-teal text-white text-[8px] font-bold rounded-none px-1 py-0">
                                      Selecionado
                                    </Badge>
                                  )}
                                </div>
                              </TableCell>
                              <TableCell className="text-xs py-2.5">
                                {formatDate(rcp.DocDate)}
                              </TableCell>
                              <TableCell className="text-xs font-black text-evo-teal py-2.5">
                                {formatCurrency(rcp.DocTotal)}
                              </TableCell>
                              <TableCell className="text-xs py-2.5 text-right space-x-1" onClick={e => e.stopPropagation()}>
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="sm"
                                  className="h-7 text-[10px] font-bold text-evo-teal hover:bg-evo-teal/10 uppercase tracking-wider"
                                  onClick={() => toggleReceiptExpand(rcp.DocEntry)}
                                >
                                  {isExpanded ? 'Ocultar Itens' : 'Ver Itens'}
                                </Button>
                                <Button
                                  type="button"
                                  variant="outline"
                                  size="sm"
                                  className={`h-7 text-[9px] font-bold uppercase tracking-wider rounded-none ${isSelectedDoc ? 'bg-evo-teal text-white border-evo-teal' : 'text-evo-dark/70 hover:bg-evo-bg'}`}
                                  onClick={() => handleSelectReceiptForEvaluation(rcp)}
                                >
                                  {isSelectedDoc ? 'Vinculado' : 'Vincular'}
                                </Button>
                              </TableCell>
                            </TableRow>

                            {/* Detalhe dos Itens do Recebimento */}
                            {isExpanded && (
                              <TableRow className="bg-evo-dark/[0.02]">
                                <TableCell colSpan={4} className="p-3 pl-8">
                                  <div className="bg-white border border-evo-bg p-3 shadow-sm space-y-2">
                                    <div className="flex items-center justify-between border-b border-evo-bg pb-2">
                                      <p className="text-[10px] font-black uppercase tracking-wider text-evo-dark/70">
                                        Itens do Recebimento #{rcp.DocNum || rcp.DocEntry}
                                      </p>
                                      <span className="text-[9px] font-bold text-evo-dark/40">
                                        {rcp.DocumentLines?.length || 0} {(rcp.DocumentLines?.length === 1) ? 'item' : 'itens'}
                                      </span>
                                    </div>

                                    {(!rcp.DocumentLines || rcp.DocumentLines.length === 0) ? (
                                      <p className="text-[10px] text-evo-dark/40 py-2 italic">Nenhum item detalhado neste recebimento.</p>
                                    ) : (
                                      <div className="overflow-x-auto">
                                        <table className="w-full text-left text-[11px]">
                                          <thead>
                                            <tr className="border-b border-evo-bg/60 text-[9px] font-black uppercase tracking-wider text-evo-dark/50">
                                              <th className="py-1.5 pr-3">Código do Item</th>
                                              <th className="py-1.5 px-3">Descrição</th>
                                              <th className="py-1.5 px-3 text-right">Quantidade</th>
                                              <th className="py-1.5 pl-3 text-right">Valor Unitário</th>
                                            </tr>
                                          </thead>
                                          <tbody className="divide-y divide-evo-bg/40">
                                            {rcp.DocumentLines.map((line: any, idx: number) => (
                                              <tr key={idx} className="hover:bg-evo-bg/20">
                                                <td className="py-1.5 pr-3 font-mono font-bold text-evo-dark/80">{line.ItemCode || '-'}</td>
                                                <td className="py-1.5 px-3 text-evo-dark font-medium">{line.ItemDescription || line.Dscription || '-'}</td>
                                                <td className="py-1.5 px-3 text-right font-bold text-evo-dark">{line.Quantity}</td>
                                                <td className="py-1.5 pl-3 text-right font-black text-evo-teal">{formatCurrency(line.Price || line.UnitPrice || 0)}</td>
                                              </tr>
                                            ))}
                                          </tbody>
                                        </table>
                                      </div>
                                    )}
                                  </div>
                                </TableCell>
                              </TableRow>
                            )}
                          </React.Fragment>
                        );
                      })}
                    </TableBody>
                  </Table>
                </div>
              )}
            </div>

            <DialogFooter className="pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsModalOpen(false)}
                className="rounded-none uppercase text-[10px] font-black tracking-widest"
              >
                Cancelar
              </Button>
              <Button type="submit" disabled={isSubmitLoading} className="evo-button-primary rounded-none">
                {isSubmitLoading ? 'Gravando...' : 'Gravar Avaliação'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Modal de Busca de Fornecedores */}
      <CustomerSelectionModal
        isOpen={isSupplierModalOpen}
        onClose={() => setIsSupplierModalOpen(false)}
        partnerType="supplier"
        title="Selecionar Fornecedor"
        onSelect={handleSelectSupplier}
      />

      {/* Tabela Principal de Controle de Qualidade */}
      <Card className="evo-card border-none overflow-hidden">
        <Table>
          <TableHeader className="bg-evo-dark">
            <TableRow className="border-none hover:bg-transparent">
              <TableHead className="text-[10px] font-black uppercase tracking-[0.2em] text-white/50 px-6">ID / Doc</TableHead>
              <TableHead className="text-[10px] font-black uppercase tracking-[0.2em] text-white/50 px-6">Fornecedor</TableHead>
              <TableHead className="text-[10px] font-black uppercase tracking-[0.2em] text-white/50 px-6">Data</TableHead>
              <TableHead className="text-[10px] font-black uppercase tracking-[0.2em] text-white/50 px-6">IPF</TableHead>
              <TableHead className="text-[10px] font-black uppercase tracking-[0.2em] text-white/50 px-6">Status</TableHead>
              <TableHead className="text-[10px] font-black uppercase tracking-[0.2em] text-white/50 px-6">Aviso</TableHead>
              <TableHead className="text-[10px] font-black uppercase tracking-[0.2em] text-white/50 px-6">Avaliação (At/Pr/Qt/Dc/Ql)</TableHead>
              <TableHead className="text-[10px] font-black uppercase tracking-[0.2em] text-white/50 px-6 text-right">Ações</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow>
                <TableCell colSpan={8} className="text-center py-20 text-[10px] font-black uppercase tracking-widest text-evo-dark/20 animate-pulse">Consultando base SAP...</TableCell>
              </TableRow>
            ) : records.length === 0 ? (
              <TableRow>
                <TableCell colSpan={8} className="text-center py-20 text-[10px] font-black uppercase tracking-widest text-evo-dark/20 italic">Sem registros de qualidade cadastrados.</TableCell>
              </TableRow>
            ) : records.map((rec, i) => (
              <TableRow key={i} className="border-evo-bg hover:bg-evo-teal/5 transition-colors">
                <TableCell className="px-6 py-5 font-black text-xs text-evo-dark">
                  #{rec.DocNum || rec.DocEntry || i + 1}
                </TableCell>
                <TableCell className="px-6 py-5">
                  <div className="flex flex-col max-w-xs">
                    <span className="text-xs font-bold text-evo-dark leading-snug">{rec.CardName || '-'}</span>
                    {rec.CardCode && <span className="text-[10px] font-mono text-evo-dark/40">{rec.CardCode}</span>}
                  </div>
                </TableCell>
                <TableCell className="px-6 py-5 text-xs text-evo-dark/70">
                  {formatDate(rec.DocDate)}
                </TableCell>
                <TableCell className="px-6 py-5 font-black text-xl text-evo-teal tracking-tighter">
                  {Number(rec.U_IPF || 0).toFixed(2)}
                </TableCell>
                <TableCell className="px-6 py-5">
                  <Badge className="bg-evo-dark text-white rounded-none text-[9px] font-black px-2 py-0.5">{rec.U_Status || 'AT'}</Badge>
                </TableCell>
                <TableCell className="px-6 py-5">
                  <span className={`text-[10px] font-bold uppercase tracking-tight ${Number(rec.U_IPF || 0) < 10 ? 'text-rose-600' : 'text-evo-teal'}`}>
                    {rec.U_Aviso_IPF || (Number(rec.U_IPF || 0) < 10 ? 'Fornecedor Crítico' : 'Adequado')}
                  </span>
                </TableCell>
                <TableCell className="px-6 py-5 text-[10px] font-bold text-evo-dark/40 tracking-widest">
                  {rec.U_Atendimento ?? 0}/{rec.U_Prazo ?? 0}/{rec.U_Quantidade ?? 0}/{rec.U_Documentacao ?? 0}/{rec.U_Qualidade ?? 0}
                </TableCell>
                <TableCell className="px-6 py-5 text-right">
                  <Button
                    variant="outline"
                    size="sm"
                    className="rounded-none text-[10px] font-bold uppercase tracking-wider h-8"
                    onClick={() => handleOpenEvaluateRecord(rec)}
                  >
                    Avaliar / Histórico
                  </Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Card>
    </motion.div>
  );
}

function MaintenanceView() {
  const [records, setRecords] = useState<any[]>([]);
  const [calibrations, setCalibrations] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitLoading, setIsSubmitLoading] = useState(false);

  const [formData, setFormData] = useState({
    U_ITEM: '',
    U_ItemName: '',
    U_QT: '',
    U_NumSerFab: '',
    U_DtInicia: new Date().toISOString().split('T')[0],
    U_TipoPrev: 'S',
    U_TipoCor: 'N',
    U_DtVenc: new Date().toISOString().split('T')[0],
    U_Insp: '',
    U_DescInsp: '',
    U_Aprov: '',
    U_DescAprov: '',
    U_Forn: '',
    U_DescForn: '',
    U_OBS: '',
    U_Fabricante: '',
    U_Modelo: '',
    U_CCusto: ''
  });

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setIsLoading(true);
    try {
      const [maint, calib] = await Promise.all([
        sapService.getMaintenanceRecords(),
        sapService.getCalibrationRecords()
      ]);
      setRecords(maint || []);
      setCalibrations(calib || []);
    } catch (error) {
      toast.error('Erro ao carregar dados de manutenção e calibração.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitLoading(true);
    try {
      await sapService.createMaintenanceRecord(formData);
      toast.success('Intervenção de manutenção registrada!');
      fetchData();
      setFormData({
        U_ITEM: '',
        U_ItemName: '',
        U_QT: '',
        U_NumSerFab: '',
        U_DtInicia: new Date().toISOString().split('T')[0],
        U_TipoPrev: 'S',
        U_TipoCor: 'N',
        U_DtVenc: new Date().toISOString().split('T')[0],
        U_Insp: '',
        U_DescInsp: '',
        U_Aprov: '',
        U_DescAprov: '',
        U_Forn: '',
        U_DescForn: '',
        U_OBS: '',
        U_Fabricante: '',
        U_Modelo: '',
        U_CCusto: ''
      });
    } catch (error) {
      toast.error('Erro ao salvar manutenção.');
    } finally {
      setIsSubmitLoading(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-10"
    >
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tighter text-evo-dark uppercase">Manutenção & Calibração</h1>
          <div className="h-1 w-12 bg-evo-teal rounded-full my-2" />
          <p className="text-xs font-bold uppercase tracking-widest text-evo-dark/40">Controle de intervenções e calibração de equipamentos</p>
        </div>

        <Dialog>
          <DialogTrigger render={
            <Button className="evo-button-primary shadow-xl">Registrar Intervenção</Button>
          } />
          <DialogContent className="max-w-4xl rounded-none">
            <DialogHeader>
              <DialogTitle className="uppercase tracking-tight font-black">Nova Manutenção (QLT_CAB)</DialogTitle>
              <CardDescription className="text-[10px] uppercase tracking-widest">Cadastro de intervenção preventiva ou corretiva conforme padrão SAP</CardDescription>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-6 py-4">
              <div className="grid grid-cols-2 gap-x-8 gap-y-4">
                {/* Left Column */}
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <Label className="text-[9px] font-black uppercase tracking-tight text-evo-dark/60">Nº do Item</Label>
                      <Input value={formData.U_ITEM} onChange={e => setFormData({ ...formData, U_ITEM: e.target.value })} className="rounded-none h-10 border-evo-bg" />
                    </div>
                    <div className="space-y-1.5">
                      <Label className="text-[9px] font-black uppercase tracking-tight text-evo-dark/60">QT</Label>
                      <Input value={formData.U_QT} onChange={e => setFormData({ ...formData, U_QT: e.target.value })} className="rounded-none h-10 border-evo-bg" />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <Label className="text-[9px] font-black uppercase tracking-tight text-evo-dark/60">Nº Série Fabricante</Label>
                    <Input value={formData.U_NumSerFab} onChange={e => setFormData({ ...formData, U_NumSerFab: e.target.value })} className="rounded-none h-10 border-evo-bg" />
                  </div>

                  <div className="flex gap-8 py-2">
                    <div className="flex items-center space-x-2">
                      <input type="checkbox" id="prev" checked={formData.U_TipoPrev === 'S'} onChange={e => setFormData({ ...formData, U_TipoPrev: e.target.checked ? 'S' : 'N' })} className="border-evo-dark" />
                      <Label htmlFor="prev" className="text-[9px] font-black uppercase tracking-tight">Preventiva</Label>
                    </div>
                    <div className="flex items-center space-x-2">
                      <input type="checkbox" id="cor" checked={formData.U_TipoCor === 'S'} onChange={e => setFormData({ ...formData, U_TipoCor: e.target.checked ? 'S' : 'N' })} className="border-evo-dark" />
                      <Label htmlFor="cor" className="text-[9px] font-black uppercase tracking-tight">Corretiva</Label>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <Label className="text-[9px] font-black uppercase tracking-tight text-evo-dark/60">Data Vencimento</Label>
                    <Input type="date" value={formData.U_DtVenc} onChange={e => setFormData({ ...formData, U_DtVenc: e.target.value })} className="rounded-none h-10 border-evo-bg" />
                  </div>

                  <div className="grid grid-cols-3 gap-2 items-end">
                    <div className="space-y-1.5 col-span-1">
                      <Label className="text-[9px] font-black uppercase tracking-tight text-evo-dark/60">Cód. Inspecionado</Label>
                      <Input value={formData.U_Insp} onChange={e => setFormData({ ...formData, U_Insp: e.target.value })} className="rounded-none h-10 border-evo-bg" />
                    </div>
                    <div className="space-y-1.5 col-span-2">
                      <Label className="text-[9px] font-black uppercase tracking-tight text-evo-dark/60">Inspecionado Por</Label>
                      <Input value={formData.U_DescInsp} onChange={e => setFormData({ ...formData, U_DescInsp: e.target.value })} className="rounded-none h-10 border-evo-bg" />
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-2 items-end">
                    <div className="space-y-1.5 col-span-1">
                      <Label className="text-[9px] font-black uppercase tracking-tight text-evo-dark/60">Cód. Aprovador</Label>
                      <Input value={formData.U_Aprov} onChange={e => setFormData({ ...formData, U_Aprov: e.target.value })} className="rounded-none h-10 border-evo-bg" />
                    </div>
                    <div className="space-y-1.5 col-span-2">
                      <Label className="text-[9px] font-black uppercase tracking-tight text-evo-dark/60">Aprovado Por</Label>
                      <Input value={formData.U_DescAprov} onChange={e => setFormData({ ...formData, U_DescAprov: e.target.value })} className="rounded-none h-10 border-evo-bg" />
                    </div>
                  </div>
                </div>

                {/* Right Column */}
                <div className="space-y-4">
                  <div className="space-y-1.5">
                    <Label className="text-[9px] font-black uppercase tracking-tight text-evo-dark/60">Descrição do Equipamento</Label>
                    <Input value={formData.U_ItemName} onChange={e => setFormData({ ...formData, U_ItemName: e.target.value })} className="rounded-none h-10 border-evo-bg" />
                  </div>

                  <div className="space-y-1.5">
                    <Label className="text-[9px] font-black uppercase tracking-tight text-evo-dark/60">Data da Manutenção</Label>
                    <Input type="date" value={formData.U_DtInicia} onChange={e => setFormData({ ...formData, U_DtInicia: e.target.value })} className="rounded-none h-10 border-evo-bg" />
                  </div>

                  <div className="grid grid-cols-3 gap-2 items-end">
                    <div className="space-y-1.5 col-span-1">
                      <Label className="text-[9px] font-black uppercase tracking-tight text-evo-dark/60">Fornecedor</Label>
                      <Input value={formData.U_Forn} onChange={e => setFormData({ ...formData, U_Forn: e.target.value })} className="rounded-none h-10 border-evo-bg" />
                    </div>
                    <div className="space-y-1.5 col-span-2">
                      <Label className="text-[9px] font-black uppercase tracking-tight text-evo-dark/60">Nome do Fornecedor</Label>
                      <Input value={formData.U_DescForn} onChange={e => setFormData({ ...formData, U_DescForn: e.target.value })} className="rounded-none h-10 border-evo-bg" />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <Label className="text-[9px] font-black uppercase tracking-tight text-evo-dark/60">Observação</Label>
                    <textarea value={formData.U_OBS} onChange={e => setFormData({ ...formData, U_OBS: e.target.value })} className="w-full rounded-none border border-evo-bg min-h-[80px] p-2 text-xs" />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <Label className="text-[9px] font-black uppercase tracking-tight text-evo-dark/60">Fabricante</Label>
                      <Input value={formData.U_Fabricante} onChange={e => setFormData({ ...formData, U_Fabricante: e.target.value })} className="rounded-none h-10 border-evo-bg" />
                    </div>
                    <div className="space-y-1.5">
                      <Label className="text-[9px] font-black uppercase tracking-tight text-evo-dark/60">Modelo</Label>
                      <Input value={formData.U_Modelo} onChange={e => setFormData({ ...formData, U_Modelo: e.target.value })} className="rounded-none h-10 border-evo-bg" />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <Label className="text-[9px] font-black uppercase tracking-tight text-evo-dark/60">Centro de Custo</Label>
                    <Input value={formData.U_CCusto} onChange={e => setFormData({ ...formData, U_CCusto: e.target.value })} className="rounded-none h-10 border-evo-bg" />
                  </div>
                </div>
              </div>

              <DialogFooter>
                <DialogClose render={
                  <Button variant="outline" className="rounded-none uppercase text-[10px] font-black tracking-widest">Cancelar</Button>
                } />
                <Button type="submit" disabled={isSubmitLoading} className="evo-button-primary rounded-none">
                  {isSubmitLoading ? 'Gravando...' : 'Gravar Registro'}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <Tabs defaultValue="maintenance">
        <TabsList className="bg-evo-bg p-1 h-auto mb-6 rounded-none">
          <TabsTrigger value="maintenance" className="rounded-none px-8 py-2 text-[10px] font-black uppercase tracking-widest data-[state=active]:bg-evo-dark data-[state=active]:text-white">Fila de Manutenções</TabsTrigger>
          <TabsTrigger value="calibration" className="rounded-none px-8 py-2 text-[10px] font-black uppercase tracking-widest data-[state=active]:bg-evo-dark data-[state=active]:text-white">Histórico de Calibração</TabsTrigger>
        </TabsList>

        <TabsContent value="maintenance">
          <Card className="evo-card border-none overflow-hidden">
            <Table>
              <TableHeader className="bg-evo-dark">
                <TableRow className="border-none hover:bg-transparent">
                  <TableHead className="text-[10px] font-black uppercase tracking-[0.2em] text-white/50 px-6">Equipamento</TableHead>
                  <TableHead className="text-[10px] font-black uppercase tracking-[0.2em] text-white/50 px-6">Tipo</TableHead>
                  <TableHead className="text-[10px] font-black uppercase tracking-[0.2em] text-white/50 px-6">Vencimento</TableHead>
                  <TableHead className="text-[10px] font-black uppercase tracking-[0.2em] text-white/50 px-6">Profissional</TableHead>
                  <TableHead className="text-[10px] font-black uppercase tracking-[0.2em] text-white/50 px-6">Fornecedor</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading ? (
                  <TableRow>
                    <TableCell colSpan={5} className="text-center py-20 text-[10px] font-black uppercase tracking-widest text-evo-dark/20 animate-pulse">Sincronizando com SAP Service Layer...</TableCell>
                  </TableRow>
                ) : records.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={5} className="text-center py-20 text-[10px] font-black uppercase tracking-widest text-evo-dark/20 italic">Sem manutenções agendadas.</TableCell>
                  </TableRow>
                ) : records.map((rec, i) => (
                  <TableRow key={i} className="border-evo-bg hover:bg-evo-teal/5 transition-colors">
                    <TableCell className="px-6 py-5">
                      <p className="text-[11px] font-black uppercase tracking-tight text-evo-dark">{rec.U_ItemName || 'S/D'}</p>
                      <p className="text-[9px] font-bold text-evo-teal/60 tracking-widest">{rec.U_ITEM}</p>
                    </TableCell>
                    <TableCell className="px-6 py-5">
                      <Badge className={`rounded-none text-[9px] font-black ${rec.U_TipoPrev === 'S' ? 'bg-evo-teal text-white' : 'bg-rose-500 text-white'}`}>
                        {rec.U_TipoPrev === 'S' ? 'PREVENTIVA' : 'CORRETIVA'}
                      </Badge>
                    </TableCell>
                    <TableCell className="px-6 py-5 text-xs font-bold text-evo-dark">
                      {rec.U_DtVenc ? new Date(rec.U_DtVenc).toLocaleDateString('pt-BR') : '-'}
                    </TableCell>
                    <TableCell className="px-6 py-5 text-[10px] font-bold uppercase tracking-tight text-evo-dark/60">{rec.U_Insp || '-'}</TableCell>
                    <TableCell className="px-6 py-5 text-[10px] font-bold uppercase tracking-tight text-evo-dark/60">{rec.U_Forn || '-'}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Card>
        </TabsContent>

        <TabsContent value="calibration">
          <Card className="evo-card border-none overflow-hidden">
            <Table>
              <TableHeader className="bg-evo-dark">
                <TableRow className="border-none hover:bg-transparent">
                  <TableHead className="text-[10px] font-black uppercase tracking-[0.2em] text-white/50 px-6">Data Calib.</TableHead>
                  <TableHead className="text-[10px] font-black uppercase tracking-[0.2em] text-white/50 px-6">Certificado</TableHead>
                  <TableHead className="text-[10px] font-black uppercase tracking-[0.2em] text-white/50 px-6">Laboratório</TableHead>
                  <TableHead className="text-[10px] font-black uppercase tracking-[0.2em] text-white/50 px-6">Maior Erro</TableHead>
                  <TableHead className="text-[10px] font-black uppercase tracking-[0.2em] text-white/50 px-6">Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading ? (
                  <TableRow>
                    <TableCell colSpan={5} className="text-center py-20 text-[10px] font-black uppercase tracking-widest text-evo-dark/20 animate-pulse">Estabelecendo handshake SAP...</TableCell>
                  </TableRow>
                ) : calibrations.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={5} className="text-center py-20 text-[10px] font-black uppercase tracking-widest text-evo-dark/20 italic">Sem registros de calibração localizados.</TableCell>
                  </TableRow>
                ) : calibrations.map((cal, i) => (
                  <TableRow key={i} className="border-evo-bg hover:bg-evo-teal/5 transition-colors">
                    <TableCell className="px-6 py-4 text-xs font-bold">{cal.U_DtCalib ? new Date(cal.U_DtCalib).toLocaleDateString('pt-BR') : '-'}</TableCell>
                    <TableCell className="px-6 py-4 uppercase font-black text-[10px] tracking-widest text-evo-dark">{cal.U_Certificado}</TableCell>
                    <TableCell className="px-6 py-4 uppercase font-bold text-[10px] text-evo-dark/60">{cal.U_Lab}</TableCell>
                    <TableCell className="px-6 py-4 font-black text-rose-500">{cal.U_MajorErro || cal.U_MaiorErro || 0}%</TableCell>
                    <TableCell className="px-6 py-4">
                      <Badge className={`rounded-none text-[8px] font-black uppercase tracking-widest ${cal.U_Status?.toLowerCase().includes('ok') ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                        {cal.U_Status || 'OK'}
                      </Badge>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Card>
        </TabsContent>
      </Tabs>
    </motion.div>
  );
}

function CostsView() {
  const [personnel, setPersonnel] = useState<any[]>([]);
  const [rental, setRental] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitLoading, setIsSubmitLoading] = useState(false);

  const [isPersDialogOpen, setIsPersDialogOpen] = useState(false);
  const [isRentalDialogOpen, setIsRentalDialogOpen] = useState(false);
  const [isCollabLookupOpen, setIsCollabLookupOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);

  const [showPersConfirmClose, setShowPersConfirmClose] = useState(false);
  const isPersSavingRef = useRef(false);
  const [showRentalConfirmClose, setShowRentalConfirmClose] = useState(false);
  const isRentalSavingRef = useRef(false);

  const todayStr = new Date().toISOString().split('T')[0];
  const initialPersForm = {
    U_DataInicial: todayStr,
    U_DataFinal: todayStr,
    U_Colaborador: '',
    U_VlNormal: 0,
    U_StandBy: 0,
    U_StandByRate: 0,
    U_QtdDiarias: calculateNormalDiarias(todayStr, todayStr, 0, 0),
    U_QtdDiariasNormal: calculateNormalDiarias(todayStr, todayStr, 0, 0),
    U_QtdDiariasSt: 0,
    U_QtdDiariasStandBy: 0,
    U_NotNor: 0,
    U_NoturnoNor: 0,
    U_NotNob: 0,
    U_NoturnoNob: 0,
    U_HExtraDiu: 0,
    U_HExtraNot: 0,
    U_HrExtraDiurna: 0,
    U_TxExtraDiurna: 0,
    U_HrExtraNot: 0,
    U_TxExtraNot: 0,
    U_TotalGeral: 0,
    U_QtdDobra: 0,
    U_PercDobra: 50,
    U_Total: 0
  };

  const initialRentalForm = {
    U_DataInicial: new Date().toISOString().split('T')[0],
    U_DataFinal: new Date().toISOString().split('T')[0],
    U_Recurso: '',
    U_ValorBase: 0,
    U_HorasNor: 0,
    U_HorasNob: 0,
    U_HENor: 0,
    U_HENob: 0,
    U_Total: 0
  };

  const [formData, setFormData] = useState(initialPersForm);
  const [rentalFormData, setRentalFormData] = useState(initialRentalForm);

  // Recalcula Qtd Diárias (Normal) automaticamente fiel à fórmula Excel: =SE(B41="";0;C41-B41+1-K41-L41)
  const updatePersDatesOrDeductions = (updates: Partial<typeof formData>) => {
    setFormData(prev => {
      const next = { ...prev, ...updates };
      const calculatedNormal = calculateNormalDiarias(
        next.U_DataInicial,
        next.U_DataFinal,
        next.U_QtdDiariasSt ?? next.U_QtdDiariasStandBy,
        next.U_NotNor ?? next.U_NoturnoNor
      );
      return {
        ...next,
        U_QtdDiarias: calculatedNormal,
        U_QtdDiariasNormal: calculatedNormal
      };
    });
  };

  // Computa o breakdown de receitas/custos fiel à planilha Excel e ao SAP
  const currentPersBreakdown = calculatePersonnelCost({
    valorNormal: formData.U_VlNormal,
    qtdDiariasNormal: formData.U_QtdDiarias ?? formData.U_QtdDiariasNormal,
    qtdDiariasStandBy: formData.U_QtdDiariasSt ?? formData.U_QtdDiariasStandBy,
    noturnoNormal: formData.U_NotNor ?? formData.U_NoturnoNor,
    noturnoNob: formData.U_NotNob ?? formData.U_NoturnoNob,
    hExtraDiurna: formData.U_HExtraDiu,
    hExtraNoturna: formData.U_HExtraNot,
    hrExtraDiurna: formData.U_HrExtraDiurna,
    hrExtraNot: formData.U_HrExtraNot,
    qtdDobraColaborador: formData.U_QtdDobra,
    percDobraColaborador: formData.U_PercDobra
  });

  useEffect(() => {
    if (
      formData.U_StandBy !== currentPersBreakdown.standByRate ||
      formData.U_StandByRate !== currentPersBreakdown.standByRate ||
      formData.U_Total !== currentPersBreakdown.totalGeral ||
      formData.U_TxExtraDiurna !== currentPersBreakdown.totalTxExtraDiurna ||
      formData.U_TxExtraNot !== currentPersBreakdown.totalTxExtraNoturna ||
      formData.U_TotalGeral !== currentPersBreakdown.totalTaxas
    ) {
      setFormData(prev => ({
        ...prev,
        U_StandBy: currentPersBreakdown.standByRate,
        U_StandByRate: currentPersBreakdown.standByRate,
        U_Total: currentPersBreakdown.totalGeral,
        U_TxExtraDiurna: currentPersBreakdown.totalTxExtraDiurna,
        U_TxExtraNot: currentPersBreakdown.totalTxExtraNoturna,
        U_TotalGeral: currentPersBreakdown.totalTaxas
      }));
    }
  }, [
    formData.U_VlNormal,
    formData.U_QtdDiarias,
    formData.U_QtdDiariasNormal,
    formData.U_QtdDiariasSt,
    formData.U_QtdDiariasStandBy,
    formData.U_NotNor,
    formData.U_NoturnoNor,
    formData.U_NotNob,
    formData.U_NoturnoNob,
    formData.U_HExtraDiu,
    formData.U_HExtraNot,
    formData.U_HrExtraDiurna,
    formData.U_HrExtraNot,
    formData.U_QtdDobra,
    formData.U_PercDobra,
    currentPersBreakdown.standByRate,
    currentPersBreakdown.totalGeral,
    currentPersBreakdown.totalTxExtraDiurna,
    currentPersBreakdown.totalTxExtraNoturna,
    currentPersBreakdown.totalTaxas
  ]);

  const calculateRentalTotal = () => {
    const total = (Number(rentalFormData.U_ValorBase) * (Number(rentalFormData.U_HorasNor) + Number(rentalFormData.U_HorasNob))) +
      (Number(rentalFormData.U_HENor) * (Number(rentalFormData.U_ValorBase) * 1.5)) +
      (Number(rentalFormData.U_HENob) * (Number(rentalFormData.U_ValorBase) * 2.0));
    setRentalFormData(prev => ({ ...prev, U_Total: total }));
  };

  useEffect(() => {
    calculateRentalTotal();
  }, [rentalFormData.U_ValorBase, rentalFormData.U_HorasNor, rentalFormData.U_HorasNob, rentalFormData.U_HENor, rentalFormData.U_HENob]);

  useEffect(() => {
    fetchCosts();
  }, []);

  const fetchCosts = async () => {
    setIsLoading(true);
    try {
      const [pers, rent] = await Promise.all([
        sapService.getPersonnelCosts(),
        sapService.getRentalCosts()
      ]);
      setPersonnel(pers || []);
      setRental(rent || []);
    } catch (error) {
      toast.error('Erro ao carregar dados financeiros.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitLoading(true);
    isPersSavingRef.current = true;
    try {
      const payload = {
        U_DataInicial: formData.U_DataInicial ? `${formData.U_DataInicial}T00:00:00Z` : null,
        U_DataFinal: formData.U_DataFinal ? `${formData.U_DataFinal}T00:00:00Z` : null,
        U_Colaborador: formData.U_Colaborador,
        U_VlNormal: Number(formData.U_VlNormal) || 0,
        U_StandBy: Number(formData.U_StandBy ?? formData.U_StandByRate) || 0,
        U_QtdDiarias: Number(formData.U_QtdDiarias ?? formData.U_QtdDiariasNormal) || 0,
        U_QtdDiariasSt: Number(formData.U_QtdDiariasSt ?? formData.U_QtdDiariasStandBy) || 0,
        U_NotNor: Number(formData.U_NotNor ?? formData.U_NoturnoNor) || 0,
        U_NotNob: Number(formData.U_NotNob ?? formData.U_NoturnoNob) || 0,
        U_HExtraDiu: Number(formData.U_HExtraDiu) || 0,
        U_HExtraNot: Number(formData.U_HExtraNot) || 0,
        U_HrExtraDiurna: Number(formData.U_HrExtraDiurna) || 0,
        U_TxExtraDiurna: currentPersBreakdown.totalTxExtraDiurna,
        U_HrExtraNot: Number(formData.U_HrExtraNot) || 0,
        U_TxExtraNot: currentPersBreakdown.totalTxExtraNoturna,
        U_TotalGeral: currentPersBreakdown.totalTaxas,
        U_Total: currentPersBreakdown.totalGeral || Number(formData.U_Total) || 0
      };
      if (editingId) {
        await sapService.updatePersonnelCost(editingId, payload);
        toast.success('Receita de pessoal atualizada com sucesso!');
      } else {
        await sapService.createPersonnelCost(payload);
        toast.success('Receita de pessoal registrada com sucesso!');
      }
      fetchCosts();
      setIsPersDialogOpen(false);
      setFormData(initialPersForm);
      setEditingId(null);
    } catch (error) {
      toast.error('Erro ao salvar registro de receita.');
    } finally {
      setIsSubmitLoading(false);
      isPersSavingRef.current = false;
    }
  };

  const handleRentalSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitLoading(true);
    isRentalSavingRef.current = true;
    try {
      const payload: any = {
        Name: rentalFormData.U_Recurso || 'LOCAÇÃO EQUIP.',
        U_DtInicial: rentalFormData.U_DataInicial ? `${rentalFormData.U_DataInicial}T00:00:00Z` : null,
        U_DtFinal: rentalFormData.U_DataFinal ? `${rentalFormData.U_DataFinal}T00:00:00Z` : null,
        U_VlOnSite: Number(rentalFormData.U_ValorBase) || 0,
        U_Total: Number(rentalFormData.U_Total) || 0
      };
      if (editingId) {
        await sapService.updateRentalCost(editingId, payload);
        toast.success('Receita de locação atualizada com sucesso!');
      } else {
        const nextCode = await sapService.getNextRentalCostCode();
        payload.Code = nextCode;
        if (!payload.Name) payload.Name = nextCode;
        await sapService.createRentalCost(payload);
        toast.success('Receita de locação registrada com sucesso!');
      }
      fetchCosts();
      setIsRentalDialogOpen(false);
      setRentalFormData(initialRentalForm);
      setEditingId(null);
    } catch (error) {
      toast.error('Erro ao salvar registro de locação.');
    } finally {
      setIsSubmitLoading(false);
      isRentalSavingRef.current = false;
    }
  };

  const handleEditPers = (item: any) => {
    const start = item.U_DataInicial?.split('T')[0] || '';
    const end = item.U_DataFinal?.split('T')[0] || '';
    const vlNormal = Number(item.U_VlNormal) || 0;
    const standBy = Number(item.U_StandBy ?? item.U_StandByRate) || (vlNormal / 2);
    const qtdDiarias = Number(item.U_QtdDiarias ?? item.U_QtdDiariasNormal) || 0;
    const qtdDiariasSt = Number(item.U_QtdDiariasSt ?? item.U_QtdDiariasStandBy) || 0;
    const notNor = Number(item.U_NotNor ?? item.U_NoturnoNor) || 0;
    const notNob = Number(item.U_NotNob ?? item.U_NoturnoNob) || 0;
    const hExtraDiu = Number(item.U_HExtraDiu) || 0;
    const hExtraNot = Number(item.U_HExtraNot) || 0;
    const hrExtraDiurna = Number(item.U_HrExtraDiurna) || 0;
    const txExtraDiurna = Number(item.U_TxExtraDiurna) || 0;
    const hrExtraNot = Number(item.U_HrExtraNot) || 0;
    const txExtraNot = Number(item.U_TxExtraNot) || 0;
    const totalGeral = Number(item.U_TotalGeral) || 0;
    const total = Number(item.U_Total) || 0;

    setFormData({
      U_DataInicial: start,
      U_DataFinal: end,
      U_Colaborador: item.U_Colaborador || '',
      U_VlNormal: vlNormal,
      U_StandBy: standBy,
      U_StandByRate: standBy,
      U_QtdDiarias: qtdDiarias,
      U_QtdDiariasNormal: qtdDiarias,
      U_QtdDiariasSt: qtdDiariasSt,
      U_QtdDiariasStandBy: qtdDiariasSt,
      U_NotNor: notNor,
      U_NoturnoNor: notNor,
      U_NotNob: notNob,
      U_NoturnoNob: notNob,
      U_HExtraDiu: hExtraDiu,
      U_HExtraNot: hExtraNot,
      U_HrExtraDiurna: hrExtraDiurna,
      U_TxExtraDiurna: txExtraDiurna,
      U_HrExtraNot: hrExtraNot,
      U_TxExtraNot: txExtraNot,
      U_TotalGeral: totalGeral,
      U_QtdDobra: Number(item.U_QtdDobra) || 0,
      U_PercDobra: Number(item.U_PercDobra) || 50,
      U_Total: total
    });
    setEditingId(item.Code || item.DocEntry);
    setIsPersDialogOpen(true);
  };

  const handleEditRental = (item: any) => {
    setRentalFormData({
      U_DataInicial: (item.U_DtInicial || item.U_DataInicial)?.split('T')[0] || '',
      U_DataFinal: (item.U_DtFinal || item.U_DataFinal)?.split('T')[0] || '',
      U_Recurso: item.Name || item.U_Recurso || '',
      U_ValorBase: item.U_VlOnSite || item.U_ValorBase || 0,
      U_HorasNor: item.U_HorasNor || 0,
      U_HorasNob: item.U_HorasNob || 0,
      U_HENor: item.U_HENor || 0,
      U_HENob: item.U_HENob || 0,
      U_Total: item.U_Total || 0
    });
    setEditingId(item.Code || item.DocEntry);
    setIsRentalDialogOpen(true);
  };

  const handleDeletePers = async (id: any) => {
    try {
      await sapService.deletePersonnelCost(id);
      toast.success('Registro excluído com sucesso');
      fetchCosts();
    } catch (error) {
      toast.error('Erro ao excluir registro');
    }
  };

  const handleDeleteRental = async (id: any) => {
    try {
      await sapService.deleteRentalCost(id);
      toast.success('Registro excluído com sucesso');
      fetchCosts();
    } catch (error) {
      toast.error('Erro ao excluir registro');
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-10"
    >
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tighter text-evo-dark uppercase">Gestão de Receitas</h1>
          <div className="h-1 w-12 bg-evo-teal rounded-full my-2" />
          <p className="text-xs font-bold uppercase tracking-widest text-evo-dark/40">Controle financeiro operacional de receitas de colaboradores e locações</p>
        </div>

        <div className="flex gap-4">
          <Dialog open={isPersDialogOpen} onOpenChange={open => {
            if (!open) {
              if (isPersSavingRef.current) {
                setIsPersDialogOpen(false);
                setEditingId(null);
                setFormData(initialPersForm);
              } else {
                setShowPersConfirmClose(true);
              }
            } else {
              setIsPersDialogOpen(true);
            }
          }}>
            <DialogTrigger render={<Button className="evo-button-primary shadow-xl" onClick={() => {
              setEditingId(null);
              setFormData(initialPersForm);
            }} />}>Nova Receita Pessoal</DialogTrigger>
            <DialogContent className="max-w-4xl rounded-none border-evo-teal/20 shadow-2xl">
              <DialogHeader>
                <DialogTitle className="uppercase tracking-tight font-black">{editingId ? 'Editar Receita Pessoal' : 'Registro de Receita de Pessoal (CustosPessoal)'}</DialogTitle>
                <CardDescription className="text-[10px] uppercase tracking-widest">Lançamento de diárias e horas extras para controle de projetos</CardDescription>
              </DialogHeader>
              <form onSubmit={handleSubmit} className="space-y-6 py-4">
                <div className="grid grid-cols-2 gap-x-8 gap-y-4">
                  <div className="space-y-4">
                    <div className="space-y-1.5">
                      <Label className="text-[9px] font-black uppercase tracking-tight text-evo-dark/60">Colaborador (Código CO)</Label>
                      <div className="flex gap-1">
                        <Input
                          value={formData.U_Colaborador}
                          onChange={e => setFormData({ ...formData, U_Colaborador: e.target.value })}
                          className="rounded-none h-10 border-evo-bg flex-1 font-bold"
                          placeholder="Código ou Nome do Colaborador (Ex: CO...)"
                          required
                        />
                        <Button
                          type="button"
                          variant="outline"
                          className="rounded-none h-10 w-10 p-0 border-evo-bg"
                          onClick={() => setIsCollabLookupOpen(true)}
                          title="Listar Parceiros CO"
                        >
                          <Search className="w-4 h-4" />
                        </Button>
                      </div>

                      <LookupDialog
                        isOpen={isCollabLookupOpen}
                        onClose={() => setIsCollabLookupOpen(false)}
                        title="Pesquisar Colaborador (CO)"
                        placeholder="Filtrar por nome ou código..."
                        onSelect={(collab: any) => {
                          setFormData({ ...formData, U_Colaborador: collab.CardName || collab.CardCode });
                          setIsCollabLookupOpen(false);
                        }}
                        searchFn={sapService.getCollaborators}
                        renderItem={(collab: any) => (
                          <div className="flex justify-between items-center w-full">
                            <span className="font-black text-xs text-evo-dark">{collab.CardCode}</span>
                            <span className="text-[11px] font-bold text-evo-dark/70 uppercase truncate max-w-[280px]">{collab.CardName}</span>
                          </div>
                        )}
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-1.5">
                        <Label className="text-[9px] font-black uppercase tracking-tight text-evo-dark/60">Data Inicial</Label>
                        <Input type="date" value={formData.U_DataInicial} onChange={e => updatePersDatesOrDeductions({ U_DataInicial: e.target.value })} className="rounded-none h-10 border-evo-bg" />
                      </div>
                      <div className="space-y-1.5">
                        <Label className="text-[9px] font-black uppercase tracking-tight text-evo-dark/60">Data Final</Label>
                        <Input type="date" value={formData.U_DataFinal} onChange={e => updatePersDatesOrDeductions({ U_DataFinal: e.target.value })} className="rounded-none h-10 border-evo-bg" />
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-4 border-t border-evo-bg pt-4">
                      <div className="space-y-1.5">
                        <Label className="text-[9px] font-black uppercase tracking-tight text-evo-dark/60">Valor Normal (R$)</Label>
                        <Input type="number" step="0.01" value={formData.U_VlNormal} onChange={e => setFormData({ ...formData, U_VlNormal: parseFloat(e.target.value) || 0 })} className="rounded-none h-10 border-evo-bg" />
                      </div>
                      <div className="space-y-1.5">
                        <div className="flex justify-between items-center">
                          <Label className="text-[9px] font-black uppercase tracking-tight text-evo-dark/60">Qtd Diárias (Normal)</Label>
                          <span className="text-[8px] font-bold text-evo-teal tracking-tighter" title="Fórmula Excel: =SE(B41=&quot;&quot;;0;C41-B41+1-K41-L41)">Auto (Excel)</span>
                        </div>
                        <Input type="number" step="0.5" value={formData.U_QtdDiariasNormal} onChange={e => setFormData({ ...formData, U_QtdDiariasNormal: parseFloat(e.target.value) || 0 })} className="rounded-none h-10 border-evo-bg font-bold" />
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-1.5 opacity-60">
                        <Label className="text-[9px] font-black uppercase tracking-tight text-evo-dark/60">Stand-by Rate (R$) - Automático</Label>
                        <Input type="number" step="0.01" value={formData.U_StandByRate} readOnly className="rounded-none h-10 border-evo-bg bg-evo-bg/50 cursor-not-allowed" />
                      </div>
                      <div className="space-y-1.5">
                        <Label className="text-[9px] font-black uppercase tracking-tight text-evo-dark/60">Qtd Diárias (Stand-by)</Label>
                        <DecimalInput value={formData.U_QtdDiariasStandBy} onChange={val => updatePersDatesOrDeductions({ U_QtdDiariasStandBy: val })} className="rounded-none h-10 border-evo-bg" />
                      </div>
                    </div>
                  </div>

                  <div className="space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-1.5">
                        <Label className="text-[9px] font-black uppercase tracking-tight text-evo-dark/60">Noturno Normal</Label>
                        <DecimalInput value={formData.U_NoturnoNor} onChange={val => updatePersDatesOrDeductions({ U_NoturnoNor: val })} className="rounded-none h-10 border-evo-bg" />
                      </div>
                      <div className="space-y-1.5">
                        <Label className="text-[9px] font-black uppercase tracking-tight text-evo-dark/60">Noturno Dobrado</Label>
                        <DecimalInput value={formData.U_NoturnoNob} onChange={val => setFormData({ ...formData, U_NoturnoNob: val })} className="rounded-none h-10 border-evo-bg" />
                      </div>
                    </div>

                    {/* Dobra de Colaborador (Proposta Comercial - 40% ou 50%) */}
                    <div className="p-3 bg-amber-500/10 border border-amber-500/30 rounded-none space-y-2">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-1.5">
                          <span className="text-[10px] font-black uppercase tracking-tight text-evo-dark">Dobra de Colaborador</span>
                          <span className="text-[8px] font-bold px-1.5 py-0.5 bg-amber-500/20 text-amber-900 border border-amber-500/30 uppercase tracking-tighter">Proposta Comercial</span>
                        </div>
                        <span className="text-[9px] font-bold text-evo-dark/70 font-mono">
                          {formData.U_PercDobra || 50}% da Diária (R$ {((Number(formData.U_VlNormal) * (Number(formData.U_PercDobra) || 50)) / 100).toFixed(2)})
                        </span>
                      </div>

                      <div className="grid grid-cols-2 gap-3 items-end">
                        <div className="space-y-1">
                          <div className="flex justify-between items-center">
                            <Label className="text-[9px] font-black uppercase tracking-tight text-evo-dark/70">Qtd Dobras</Label>
                            <span className="text-[8px] font-bold text-amber-800">Decimais (ex: 1 ou 1,5)</span>
                          </div>
                          <DecimalInput
                            value={formData.U_QtdDobra}
                            onChange={val => setFormData({ ...formData, U_QtdDobra: val })}
                            className="rounded-none h-9 border-amber-300 bg-white font-bold"
                            placeholder="0,0"
                          />
                        </div>

                        <div className="space-y-1">
                          <Label className="text-[9px] font-black uppercase tracking-tight text-evo-dark/70">Percentual da Proposta</Label>
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => setFormData({ ...formData, U_PercDobra: 40 })}
                              className={`flex-1 h-9 text-xs font-black uppercase transition-all border ${formData.U_PercDobra === 40
                                  ? 'bg-amber-600 text-white border-amber-600 shadow-sm'
                                  : 'bg-white text-evo-dark border-evo-bg hover:bg-amber-50'
                                }`}
                            >
                              40%
                            </button>
                            <button
                              type="button"
                              onClick={() => setFormData({ ...formData, U_PercDobra: 50 })}
                              className={`flex-1 h-9 text-xs font-black uppercase transition-all border ${formData.U_PercDobra === 50
                                  ? 'bg-amber-600 text-white border-amber-600 shadow-sm'
                                  : 'bg-white text-evo-dark border-evo-bg hover:bg-amber-50'
                                }`}
                            >
                              50%
                            </button>
                          </div>
                        </div>
                      </div>

                      {Number(formData.U_QtdDobra) > 0 && (
                        <div className="flex justify-between items-center text-[10px] font-bold text-amber-900 bg-amber-100/80 px-2 py-1 border-l-2 border-amber-600">
                          <span>Subtotal Dobra ({formData.U_QtdDobra}x @ {formData.U_PercDobra}%):</span>
                          <span className="font-mono font-black">R$ {currentPersBreakdown.totalDobraColaborador.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</span>
                        </div>
                      )}
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-1.5">
                        <div className="flex justify-between items-center">
                          <Label className="text-[9px] font-black uppercase tracking-tight text-evo-dark/60">HExtraDiu (Total)</Label>
                          <span className="text-[8px] font-bold text-evo-teal tracking-tight" title="Horas no total da linha">Decimais (ex: 2,5)</span>
                        </div>
                        <DecimalInput
                          value={formData.U_HExtraDiu}
                          onChange={val => setFormData({ ...formData, U_HExtraDiu: val })}
                          className="rounded-none h-10 border-evo-bg font-bold"
                          placeholder="0,0"
                          title="Ex: 2,5 ou 2.5 ou 2:30"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <div className="flex justify-between items-center">
                          <Label className="text-[9px] font-black uppercase tracking-tight text-evo-dark/60">HExtraNot (Total)</Label>
                          <span className="text-[8px] font-bold text-evo-teal tracking-tight" title="Horas no total da linha">Decimais (ex: 2,5)</span>
                        </div>
                        <DecimalInput
                          value={formData.U_HExtraNot}
                          onChange={val => setFormData({ ...formData, U_HExtraNot: val })}
                          className="rounded-none h-10 border-evo-bg font-bold"
                          placeholder="0,0"
                          title="Ex: 2,5 ou 2.5 ou 2:30"
                        />
                      </div>
                    </div>

                    {/* Seção Taxas Extras SAP (Hr Extra Diurna, TxExtraDiurna, Hr Extra Not, TxExtraNot, Total Taxas) */}
                    <div className="p-3 bg-slate-50 border border-slate-200 rounded-none space-y-3">
                      <div className="flex items-center justify-between border-b border-slate-200 pb-1.5">
                        <span className="text-[10px] font-black uppercase tracking-tight text-evo-dark">Taxas Extras SAP (Tabela @CUSTOSPESSOAL)</span>
                        <span className="text-[9px] font-bold font-mono text-evo-teal">Total Taxas: R$ {currentPersBreakdown.totalTaxas.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</span>
                      </div>

                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-1">
                          <div className="flex justify-between items-center">
                            <Label className="text-[9px] font-black uppercase tracking-tight text-evo-dark/70">Hr Extra Diurna</Label>
                            <span className="text-[8px] font-bold text-slate-500">Taxa: R$ {currentPersBreakdown.totalTxExtraDiurna.toFixed(2)}</span>
                          </div>
                          <DecimalInput
                            value={formData.U_HrExtraDiurna}
                            onChange={val => setFormData({ ...formData, U_HrExtraDiurna: val })}
                            className="rounded-none h-9 border-slate-300 bg-white font-bold"
                            placeholder="0,0"
                          />
                        </div>

                        <div className="space-y-1">
                          <div className="flex justify-between items-center">
                            <Label className="text-[9px] font-black uppercase tracking-tight text-evo-dark/70">Hr Extra Not</Label>
                            <span className="text-[8px] font-bold text-slate-500">Taxa: R$ {currentPersBreakdown.totalTxExtraNoturna.toFixed(2)}</span>
                          </div>
                          <DecimalInput
                            value={formData.U_HrExtraNot}
                            onChange={val => setFormData({ ...formData, U_HrExtraNot: val })}
                            className="rounded-none h-9 border-slate-300 bg-white font-bold"
                            placeholder="0,0"
                          />
                        </div>
                      </div>
                    </div>

                    <div className="p-4 bg-evo-dark text-white rounded-none mt-2 space-y-2 border-l-4 border-evo-teal">
                      <div className="flex justify-between items-center text-[10px] uppercase text-white/60 font-semibold border-b border-white/10 pb-1">
                        <span>Detalhamento dos Cálculos (Excel / SAP)</span>
                        <span>Multiplicadores</span>
                      </div>
                      <div className="grid grid-cols-2 gap-x-3 gap-y-1 text-[10px]">
                        <div className="flex justify-between text-white/80">
                          <span>Diárias Normais:</span>
                          <span className="font-mono font-bold">R$ {currentPersBreakdown.totalDiariasNormal.toFixed(2)}</span>
                        </div>
                        <div className="flex justify-between text-white/80">
                          <span>Diárias Stand-by (50%):</span>
                          <span className="font-mono font-bold">R$ {currentPersBreakdown.totalDiariasStandBy.toFixed(2)}</span>
                        </div>
                        <div className="flex justify-between text-white/80">
                          <span>Noturno Normal (8%):</span>
                          <span className="font-mono font-bold">R$ {currentPersBreakdown.totalNoturnoNormal.toFixed(2)}</span>
                        </div>
                        <div className="flex justify-between text-white/80">
                          <span>Noturno Dobrado:</span>
                          <span className="font-mono font-bold">R$ {currentPersBreakdown.totalNoturnoNob.toFixed(2)}</span>
                        </div>
                        <div className="flex justify-between text-amber-300">
                          <span>Dobra Colaborador ({currentPersBreakdown.percDobraColaborador}%):</span>
                          <span className="font-mono font-bold">R$ {currentPersBreakdown.totalDobraColaborador.toFixed(2)}</span>
                        </div>
                        <div className="flex justify-between text-white/80">
                          <span>H.E. Diurna (1.5x):</span>
                          <span className="font-mono font-bold">R$ {currentPersBreakdown.totalHExtraDiurna.toFixed(2)}</span>
                        </div>
                        <div className="flex justify-between text-white/80">
                          <span>H.E. Noturna (1.5x + 8%):</span>
                          <span className="font-mono font-bold">R$ {currentPersBreakdown.totalHExtraNoturna.toFixed(2)}</span>
                        </div>
                        <div className="flex justify-between text-teal-300">
                          <span>TxExtraDiurna (SAP):</span>
                          <span className="font-mono font-bold">R$ {currentPersBreakdown.totalTxExtraDiurna.toFixed(2)}</span>
                        </div>
                        <div className="flex justify-between text-teal-300">
                          <span>TxExtraNot (SAP):</span>
                          <span className="font-mono font-bold">R$ {currentPersBreakdown.totalTxExtraNoturna.toFixed(2)}</span>
                        </div>
                      </div>
                      <div className="pt-2 border-t border-white/10 flex justify-between items-center">
                        <div>
                          <p className="text-[9px] font-black uppercase tracking-[0.2em] text-white/50">Total Geral Previsto (U_Total)</p>
                          <h3 className="text-2xl font-black tracking-tighter text-evo-teal">
                            R$ {currentPersBreakdown.totalGeral.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                          </h3>
                        </div>
                        <div className="text-right text-[9px] text-white/60">
                          <div>Total Taxas (SAP): <span className="font-mono text-teal-300 font-bold">R$ {currentPersBreakdown.totalTaxas.toFixed(2)}</span></div>
                          <div>Valor Base/h: <span className="font-mono text-white/90">R$ {currentPersBreakdown.valorHora.toFixed(2)}</span></div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                <DialogFooter>
                  <Button type="button" variant="outline" onClick={() => setShowPersConfirmClose(true)} className="rounded-none uppercase text-[10px] font-black tracking-widest">Cancelar</Button>
                  <Button type="submit" disabled={isSubmitLoading} className="evo-button-primary rounded-none px-10">
                    {isSubmitLoading ? 'Gravando...' : editingId ? 'Atualizar Receita' : 'Gravar Receita'}
                  </Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>

          <ConfirmCloseModal
            isOpen={showPersConfirmClose}
            onConfirm={() => {
              setShowPersConfirmClose(false);
              setIsPersDialogOpen(false);
              setEditingId(null);
              setFormData(initialPersForm);
            }}
            onCancel={() => setShowPersConfirmClose(false)}
          />

          <Dialog open={isRentalDialogOpen} onOpenChange={open => {
            if (!open) {
              if (isRentalSavingRef.current) {
                setIsRentalDialogOpen(false);
                setEditingId(null);
                setRentalFormData(initialRentalForm);
              } else {
                setShowRentalConfirmClose(true);
              }
            } else {
              setIsRentalDialogOpen(true);
            }
          }}>
            <DialogTrigger render={<Button variant="outline" className="rounded-none h-12 uppercase text-[10px] font-black tracking-widest border-evo-dark hover:bg-evo-dark hover:text-white transition-all px-8" onClick={() => {
              setEditingId(null);
              setRentalFormData(initialRentalForm);
            }} />}>Nova Receita Locação</DialogTrigger>
            <DialogContent className="max-w-4xl rounded-none border-evo-teal/20 shadow-2xl">
              <DialogHeader>
                <DialogTitle className="uppercase tracking-tight font-black">{editingId ? 'Editar Receita de Locação' : 'Registro de Receita de Locação (CustosLoc)'}</DialogTitle>
                <CardDescription className="text-[10px] uppercase tracking-widest">Controle de receitas de equipamentos e recursos externos</CardDescription>
              </DialogHeader>
              <form onSubmit={handleRentalSubmit} className="space-y-6 py-4">
                <div className="grid grid-cols-2 gap-x-8 gap-y-4">
                  <div className="space-y-4">
                    <div className="space-y-1.5">
                      <Label className="text-[9px] font-black uppercase tracking-tight text-evo-dark/60">Equipamento / Recurso</Label>
                      <Input value={rentalFormData.U_Recurso} onChange={e => setRentalFormData({ ...rentalFormData, U_Recurso: e.target.value })} className="rounded-none h-10 border-evo-bg" placeholder="Descrição do Recurso" />
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-1.5">
                        <Label className="text-[9px] font-black uppercase tracking-tight text-evo-dark/60">Data Inicial</Label>
                        <Input type="date" value={rentalFormData.U_DataInicial} onChange={e => setRentalFormData({ ...rentalFormData, U_DataInicial: e.target.value })} className="rounded-none h-10 border-evo-bg" />
                      </div>
                      <div className="space-y-1.5">
                        <Label className="text-[9px] font-black uppercase tracking-tight text-evo-dark/60">Data Final</Label>
                        <Input type="date" value={rentalFormData.U_DataFinal} onChange={e => setRentalFormData({ ...rentalFormData, U_DataFinal: e.target.value })} className="rounded-none h-10 border-evo-bg" />
                      </div>
                    </div>
                    <div className="space-y-1.5 border-t border-evo-bg pt-4">
                      <Label className="text-[9px] font-black uppercase tracking-tight text-evo-dark/60">Valor Base (R$)</Label>
                      <Input type="number" step="0.01" value={rentalFormData.U_ValorBase} onChange={e => setRentalFormData({ ...rentalFormData, U_ValorBase: parseFloat(e.target.value) || 0 })} className="rounded-none h-10 border-evo-bg" />
                    </div>
                  </div>

                  <div className="space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-1.5">
                        <Label className="text-[9px] font-black uppercase tracking-tight text-evo-dark/60">Horas Normais</Label>
                        <DecimalInput value={rentalFormData.U_HorasNor} onChange={val => setRentalFormData({ ...rentalFormData, U_HorasNor: val })} className="rounded-none h-10 border-evo-bg" placeholder="0,0" />
                      </div>
                      <div className="space-y-1.5">
                        <Label className="text-[9px] font-black uppercase tracking-tight text-evo-dark/60">Horas Nob</Label>
                        <DecimalInput value={rentalFormData.U_HorasNob} onChange={val => setRentalFormData({ ...rentalFormData, U_HorasNob: val })} className="rounded-none h-10 border-evo-bg" placeholder="0,0" />
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-1.5">
                        <div className="flex justify-between items-center">
                          <Label className="text-[9px] font-black uppercase tracking-tight text-evo-dark/60">H. Extra Normal</Label>
                          <span className="text-[8px] font-bold text-evo-teal tracking-tight" title="Permite vírgula ou ponto (ex: 2,5 ou 2.5 ou 2:30)">Decimais (ex: 2,5)</span>
                        </div>
                        <DecimalInput
                          value={rentalFormData.U_HENor}
                          onChange={val => setRentalFormData({ ...rentalFormData, U_HENor: val })}
                          className="rounded-none h-10 border-evo-bg font-bold"
                          placeholder="0,0"
                          title="Ex: 2,5 ou 2.5 ou 2:30"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <div className="flex justify-between items-center">
                          <Label className="text-[9px] font-black uppercase tracking-tight text-evo-dark/60">H. Extra Nob</Label>
                          <span className="text-[8px] font-bold text-evo-teal tracking-tight" title="Permite vírgula ou ponto (ex: 2,5 ou 2.5 ou 2:30)">Decimais (ex: 2,5)</span>
                        </div>
                        <DecimalInput
                          value={rentalFormData.U_HENob}
                          onChange={val => setRentalFormData({ ...rentalFormData, U_HENob: val })}
                          className="rounded-none h-10 border-evo-bg font-bold"
                          placeholder="0,0"
                          title="Ex: 2,5 ou 2.5 ou 2:30"
                        />
                      </div>
                    </div>

                    <div className="p-6 bg-evo-dark text-white rounded-none mt-4">
                      <p className="text-[10px] font-black uppercase tracking-[0.2em] text-white/40">Total Receita Locação</p>
                      <h3 className="text-3xl font-black tracking-tighter text-evo-teal">
                        R$ {rentalFormData.U_Total.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                      </h3>
                    </div>
                  </div>
                </div>

                <DialogFooter>
                  <Button type="button" variant="outline" onClick={() => setShowRentalConfirmClose(true)} className="rounded-none uppercase text-[10px] font-black tracking-widest">Cancelar</Button>
                  <Button type="submit" disabled={isSubmitLoading} className="evo-button-primary rounded-none px-10">
                    {isSubmitLoading ? 'Gravando...' : editingId ? 'Atualizar Locação' : 'Gravar Locação'}
                  </Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>

          <ConfirmCloseModal
            isOpen={showRentalConfirmClose}
            onConfirm={() => {
              setShowRentalConfirmClose(false);
              setIsRentalDialogOpen(false);
              setEditingId(null);
              setRentalFormData(initialRentalForm);
            }}
            onCancel={() => setShowRentalConfirmClose(false)}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">
        <Card className="evo-card border-none overflow-hidden shadow-lg">
          <CardHeader className="bg-evo-dark px-8 py-4 flex flex-row items-center justify-between">
            <CardTitle className="text-[10px] font-black uppercase tracking-[0.4em] text-white">Receita de Pessoal (Equipes)</CardTitle>
            <Badge className="bg-evo-teal text-white border-none text-[8px] font-black uppercase tracking-wider">{personnel.length} Registros</Badge>
          </CardHeader>
          <Table>
            <TableHeader className="bg-evo-bg/50">
              <TableRow className="border-evo-bg hover:bg-transparent">
                <TableHead className="text-[9px] font-black uppercase tracking-widest px-6">Data</TableHead>
                <TableHead className="text-[9px] font-black uppercase tracking-widest px-6">Colaborador</TableHead>
                <TableHead className="text-[9px] font-black uppercase tracking-widest px-6">Total (R$)</TableHead>
                <TableHead className="text-[9px] font-black uppercase tracking-widest px-6 text-right">Ações</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow><TableCell colSpan={4} className="text-center py-10 opacity-30 animate-pulse">Buscando...</TableCell></TableRow>
              ) : personnel.length === 0 ? (
                <TableRow><TableCell colSpan={4} className="text-center py-10 text-[9px] font-black uppercase tracking-widest opacity-20">Sem registros de pessoal</TableCell></TableRow>
              ) : personnel.map((p, i) => (
                <TableRow key={i} className="border-evo-bg hover:bg-evo-teal/5 transition-colors">
                  <TableCell className="px-6 py-4 text-[10px] font-bold">{p.U_DataInicial ? new Date(p.U_DataInicial).toLocaleDateString('pt-BR') : '-'}</TableCell>
                  <TableCell className="px-6 py-4 uppercase font-black text-[10px] text-evo-dark">{p.U_Colaborador || p.U_Colaborador_Nome}</TableCell>
                  <TableCell className="px-6 py-4 font-black text-xs text-evo-teal">R$ {Number(p.U_Total || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</TableCell>
                  <TableCell className="px-6 py-4 text-right">
                    <div className="flex justify-end gap-2">
                      <button onClick={() => handleEditPers(p)} className="p-2 hover:bg-evo-bg text-evo-dark/40 hover:text-evo-teal transition-colors rounded-full" title="Editar">
                        <Edit className="w-3.5 h-3.5" />
                      </button>
                      <button onClick={() => handleDeletePers(p.DocEntry)} className="p-2 hover:bg-red-50 text-evo-dark/40 hover:text-red-500 transition-colors rounded-full" title="Excluir">
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>

        <Card className="evo-card border-none overflow-hidden shadow-lg">
          <CardHeader className="bg-evo-dark px-8 py-4 flex flex-row items-center justify-between">
            <CardTitle className="text-[10px] font-black uppercase tracking-[0.4em] text-white">Receita de Locação (Equip.)</CardTitle>
            <Badge className="bg-blue-500 text-white border-none text-[8px] font-black uppercase tracking-wider">{rental.length} Registros</Badge>
          </CardHeader>
          <Table>
            <TableHeader className="bg-evo-bg/50">
              <TableRow className="border-evo-bg hover:bg-transparent">
                <TableHead className="text-[9px] font-black uppercase tracking-widest px-6">Recurso/Locado</TableHead>
                <TableHead className="text-[9px] font-black uppercase tracking-widest px-6">Valor Base</TableHead>
                <TableHead className="text-[9px] font-black uppercase tracking-widest px-6">Total (R$)</TableHead>
                <TableHead className="text-[9px] font-black uppercase tracking-widest px-6 text-right">Ações</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow><TableCell colSpan={4} className="text-center py-10 opacity-30 animate-pulse">Buscando...</TableCell></TableRow>
              ) : rental.length === 0 ? (
                <TableRow><TableCell colSpan={4} className="text-center py-10 text-[9px] font-black uppercase tracking-widest opacity-20">Sem registros de locação</TableCell></TableRow>
              ) : rental.map((r, i) => (
                <TableRow key={i} className="border-evo-bg hover:bg-evo-teal/5 transition-colors">
                  <TableCell className="px-6 py-4 uppercase font-black text-[10px] text-evo-dark">{r.Name || r.U_Recurso || 'LOCAÇÃO EQUIP.'}</TableCell>
                  <TableCell className="px-6 py-4 text-[10px] font-bold text-evo-dark/40">R$ {Number(r.U_VlOnSite || r.U_ValorBase || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</TableCell>
                  <TableCell className="px-6 py-4 font-black text-xs text-evo-teal">R$ {Number(r.U_Total || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</TableCell>
                  <TableCell className="px-6 py-4 text-right">
                    <div className="flex justify-end gap-2">
                      <button onClick={() => handleEditRental(r)} className="p-2 hover:bg-evo-bg text-evo-dark/40 hover:text-evo-teal transition-colors rounded-full" title="Editar">
                        <Edit className="w-3.5 h-3.5" />
                      </button>
                      <button onClick={() => handleDeleteRental(r.Code || r.DocEntry)} className="p-2 hover:bg-red-50 text-evo-dark/40 hover:text-red-500 transition-colors rounded-full" title="Excluir">
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>
      </div>
    </motion.div>
  );
}

function QuotationsView({
  initialDocEntry,
  onClearSelection,
  onOpenMeasurements,
  userEmail = "",
  onNavigateToSalesOrder
}: {
  key?: string;
  initialDocEntry?: number | null;
  onClearSelection?: () => void;
  onOpenMeasurements?: () => void;
  userEmail?: string;
  onNavigateToSalesOrder?: (docEntry: number) => void;
} = {}) {
  const [quotations, setQuotations] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedQuote, setSelectedQuote] = useState<any>(null);
  const [isOrderLoading, setIsOrderLoading] = useState(false);
  const [showConfirmClose, setShowConfirmClose] = useState(false);
  const isSavingQuoteRef = useRef(false);

  // Print Layout Modal (Draft Invoice) & Confirmation Prompt
  const [isPrintModalOpen, setIsPrintModalOpen] = useState(false);
  const [orderForPrint, setOrderForPrint] = useState<any>(null);
  const [isDraftInvoicePromptOpen, setIsDraftInvoicePromptOpen] = useState(false);
  const [createdOrderData, setCreatedOrderData] = useState<any>(null);
  const [filters, setFilters] = useState<DocumentFilters>({
    docNum: '',
    wo: '',
    po: '',
    clientCode: '',
    clientName: '',
    clientCnpj: ''
  });
  const [appliedFilters, setAppliedFilters] = useState<DocumentFilters>({
    docNum: '',
    wo: '',
    po: '',
    clientCode: '',
    clientName: '',
    clientCnpj: ''
  });
  const [statusFilter, setStatusFilter] = useState<'all' | 'open' | 'closed'>('all');
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(20);
  const [hasMore, setHasMore] = useState(true);

  // States for Costs sub-modals
  const [isPersCostModalOpen, setIsPersCostModalOpen] = useState(false);
  const [isRentalCostModalOpen, setIsRentalCostModalOpen] = useState(false);
  const [activeLineIndex, setActiveLineIndex] = useState<number | null>(null);
  const [isItemLookupOpen, setIsItemLookupOpen] = useState(false);
  const [isBPLookupOpen, setIsBPLookupOpen] = useState(false);
  const [lineIndexForLookup, setLineIndexForLookup] = useState<number | null>(null);
  const [projects, setProjects] = useState<any[]>([]);
  const [costCenters, setCostCenters] = useState<any[]>([]);
  const [isProjectLookupOpen, setIsProjectLookupOpen] = useState(false);

  // Effect to auto-open if initialDocEntry is passed
  useEffect(() => {
    if (initialDocEntry) {
      const openTarget = async () => {
        try {
          const quote = await sapService.getQuotation(initialDocEntry);
          if (quote) {
            handleEdit(quote);
          }
        } catch {
          // If not found in API, check in loaded list or fallback
          const matched = quotations.find(q => q.DocEntry === initialDocEntry || q.DocNum === initialDocEntry);
          if (matched) {
            handleEdit(matched);
          }
        }
      };
      openTarget();
    }
  }, [initialDocEntry]);

  const fetchQuotations = async (targetPage = page, targetFilters = appliedFilters, targetPageSize = pageSize) => {
    setIsLoading(true);
    try {
      let clientTarget = targetFilters.clientCode;
      if (!clientTarget && targetFilters.clientName) {
        const match = sapService.findCustomerMatch(targetFilters.clientName);
        clientTarget = match ? match.CardCode : targetFilters.clientName;
      }
      const searchTarget = targetFilters.docNum || clientTarget || targetFilters.wo || targetFilters.po || '';
      const data = await sapService.getQuotations({
        skip: targetPage * targetPageSize,
        top: targetFilters.wo ? Math.max(targetPageSize, 100) : targetPageSize,
        search: searchTarget,
        wo: targetFilters.wo?.trim() || undefined
      });
      const quoteList = Array.isArray(data) ? data : [];
      setQuotations(quoteList);
      setHasMore(quoteList.length >= targetPageSize);
    } catch (error) {
      toast.error('Erro ao buscar cotações.');
    } finally {
      setIsLoading(false);
    }
  };

  const loadAuxData = async () => {
    try {
      const [projData, ccData] = await Promise.all([
        sapService.getProjects(),
        sapService.getDistributionRules()
      ]);
      setProjects(projData || []);
      setCostCenters(ccData || []);
    } catch (e) {
      console.warn('Erro ao carregar projetos ou centros de custo:', e);
    }
  };

  useEffect(() => {
    setPage(0);
    fetchQuotations(0, appliedFilters, pageSize);
    loadAuxData();
  }, []);

  const handleApplySearch = (targetFilters = filters) => {
    setPage(0);
    setAppliedFilters(targetFilters);
    fetchQuotations(0, targetFilters, pageSize);
  };

  const handleClearSearch = () => {
    const emptyFilters: DocumentFilters = {
      docNum: '',
      wo: '',
      po: '',
      clientCode: '',
      clientName: '',
      clientCnpj: ''
    };
    setFilters(emptyFilters);
    setAppliedFilters(emptyFilters);
    setPage(0);
    fetchQuotations(0, emptyFilters, pageSize);
  };

  const handlePageChange = (newPage: number) => {
    if (newPage < 0) return;
    setPage(newPage);
    fetchQuotations(newPage, appliedFilters, pageSize);
  };

  const handlePageSizeChange = (newSize: number) => {
    setPageSize(newSize);
    setPage(0);
    fetchQuotations(0, appliedFilters, newSize);
  };

  const filteredQuotations = quotations.filter(q => {
    const isOpen = q.DocumentStatus === 'bost_Open' || q.DocumentStatus === 'O';
    const matchesStatus = statusFilter === 'all' ||
      (statusFilter === 'open' && isOpen) ||
      (statusFilter === 'closed' && !isOpen);
    if (!matchesStatus) return false;

    if (appliedFilters.docNum.trim()) {
      const term = appliedFilters.docNum.trim().toLowerCase();
      const docNum = String(q.DocNum || '').toLowerCase();
      const docEntry = String(q.DocEntry || '').toLowerCase();
      if (!docNum.includes(term) && !docEntry.includes(term)) return false;
    }

    if (appliedFilters.wo.trim()) {
      const term = appliedFilters.wo.trim().toLowerCase();
      const wo = getDocumentWO(q).toLowerCase();
      if (!wo.includes(term)) return false;
    }

    if (appliedFilters.po.trim()) {
      const term = appliedFilters.po.trim().toLowerCase();
      const poCliente = String(q.NumAtCard || q.U_POCliente || '').toLowerCase();
      if (!poCliente.includes(term)) return false;
    }

    if (appliedFilters.clientCode.trim() || appliedFilters.clientName.trim()) {
      const codeTerm = appliedFilters.clientCode.trim().toLowerCase();
      const nameTerm = appliedFilters.clientName.trim();
      const cardCode = String(q.CardCode || '').toLowerCase();
      const cardName = String(q.CardName || '').toLowerCase();
      const matchesCode = codeTerm ? cardCode.includes(codeTerm) : false;
      const matchesName = nameTerm ? (cardName.includes(nameTerm.toLowerCase()) || matchPartnerQuery(q, nameTerm)) : false;
      if (!matchesCode && !matchesName) return false;
    }

    return true;
  });

  const appliedFiltersSummary = useMemo(() => {
    const parts: string[] = [];
    if (appliedFilters.docNum) parts.push(`Nº: ${appliedFilters.docNum}`);
    if (appliedFilters.wo) parts.push(`WO: ${appliedFilters.wo}`);
    if (appliedFilters.po) parts.push(`PO: ${appliedFilters.po}`);
    if (appliedFilters.clientCode || appliedFilters.clientName) {
      parts.push(`Cliente: ${appliedFilters.clientCode ? `[${appliedFilters.clientCode}] ` : ''}${appliedFilters.clientName || ''}`);
    }
    return parts.length > 0 ? parts.join(' | ') : null;
  }, [appliedFilters]);

  const handleCreateNew = () => {
    setSelectedQuote({
      CardCode: '',
      CardName: '',
      DocDueDate: new Date().toISOString().split('T')[0],
      U_Projeto: '',
      CostingCode4: '',
      NumAtCard: '',
      Comments: '',
      DiscountPercent: 0,
      TotalDiscount: 0,
      DocumentLines: [
        { ItemCode: '', ItemDescription: '', Quantity: 1, Price: 0, DiscountPercent: 0, CostingCode: 'BR', CostingCode2: 'MATRIZ', CostingCode3: 'OPER_OFF', CostingCode4: 'BASE', ProjectCode: '', U_nITEM: '', U_ItemLoc: '' }
      ]
    });
    setIsModalOpen(true);
  };

  const handleEdit = async (quote: any) => {
    try {
      const fullQuote = await sapService.getQuotation(quote.DocEntry);
      if (fullQuote && fullQuote.DocumentLines) {
        fullQuote.DocumentLines = fullQuote.DocumentLines.map((l: any) => {
          const commVal = l.CommisionPercent ?? l.CommissionPercent ?? l.Commission;
          const taxaVal = (commVal !== undefined && commVal !== null && Number(commVal) > 0)
            ? String(commVal).replace('.', ',')
            : (l.Taxa ? String(l.Taxa).replace('.', ',') : '');
          const hasTaxa = (Number(commVal) > 0) || (taxaVal !== '' && parseDecimalInput(taxaVal) > 0);
          const nItem = hasTaxa ? '' : (l.U_nItem ?? l.U_nITEM ?? '');
          const itemLoc = hasTaxa ? '' : (l.U_ItemLoc ?? l.U_ITEMLOC ?? '');

          return {
            ...l,
            Taxa: taxaVal,
            CommisionPercent: commVal !== undefined && commVal !== null ? Number(commVal) : (taxaVal ? parseDecimalInput(taxaVal) : undefined),
            CommissionPercent: commVal !== undefined && commVal !== null ? Number(commVal) : (taxaVal ? parseDecimalInput(taxaVal) : undefined),
            Commission: commVal !== undefined && commVal !== null ? Number(commVal) : (taxaVal ? parseDecimalInput(taxaVal) : undefined),
            ItemDescription: l.ItemDescription || l.ItemName || l.Dscription || '',
            DiscountPercent: Number(l.DiscountPercent) || 0,
            CostingCode: l.CostingCode || 'BR',
            CostingCode2: l.CostingCode2 || 'MATRIZ',
            CostingCode3: l.CostingCode3 || 'OPER_OFF',
            CostingCode4: l.CostingCode4 || fullQuote.CostingCode4 || fullQuote.U_Projeto || fullQuote.Project || fullQuote.ProjectCode || 'BASE',
            U_nItem: nItem,
            U_nITEM: nItem,
            U_ItemLoc: itemLoc,
            U_ITEMLOC: itemLoc,
            Price: l.Price ?? l.UnitPrice ?? 0
          };
        });
      }
      if (fullQuote) {
        fullQuote.DiscountPercent = Number(fullQuote.DiscountPercent) || 0;
        fullQuote.TotalDiscount = Number(fullQuote.TotalDiscount) || 0;
      }
      setSelectedQuote(fullQuote);
      setIsModalOpen(true);
    } catch (error) {
      toast.error('Erro ao carregar detalhes da cotação.');
    }
  };

  const handleSaveQuotation = async () => {
    if (!selectedQuote) return;
    setIsOrderLoading(true);
    isSavingQuoteRef.current = true;
    try {
      const proj = selectedQuote.CostingCode4 || selectedQuote.U_Projeto || selectedQuote.Project || selectedQuote.ProjectCode || 'BASE';
      const financialProj = resolveSapFinancialProject(proj);
      const preparedLines = (selectedQuote.DocumentLines || []).map((line: any) => {
        const taxaNum = line.Taxa !== undefined && line.Taxa !== null && String(line.Taxa).trim() !== ''
          ? parseDecimalInput(line.Taxa)
          : (Number(line.CommisionPercent ?? line.CommissionPercent ?? line.Commission) || 0);
        const hasTaxa = taxaNum > 0;

        return {
          ...line,
          Taxa: line.Taxa,
          CommisionPercent: hasTaxa ? taxaNum : 0,
          CommissionPercent: hasTaxa ? taxaNum : 0,
          Commission: hasTaxa ? taxaNum : 0,
          U_nItem: hasTaxa ? null : (line.U_nItem ?? null),
          U_nITEM: hasTaxa ? null : (line.U_nITEM ?? null),
          U_ItemLoc: hasTaxa ? null : (line.U_ItemLoc ?? null),
          U_ITEMLOC: hasTaxa ? null : (line.U_ITEMLOC ?? null),
          DiscountPercent: Number(line.DiscountPercent) || 0,
          CostingCode: line.CostingCode || 'BR',
          CostingCode2: line.CostingCode2 || 'MATRIZ',
          CostingCode3: line.CostingCode3 || 'OPER_OFF',
          CostingCode4: line.CostingCode4 || proj,
          ProjectCode: resolveSapFinancialProject(line.ProjectCode) || undefined
        };
      });

      const quoteToSave = {
        ...selectedQuote,
        DiscountPercent: selectedQuote.DiscountPercent !== undefined ? Number(selectedQuote.DiscountPercent) : 0,
        TotalDiscount: selectedQuote.TotalDiscount !== undefined ? Number(selectedQuote.TotalDiscount) : 0,
        U_Projeto: proj !== 'BASE' ? proj : undefined,
        Project: financialProj || undefined,
        ProjectCode: financialProj || undefined,
        CostingCode4: proj,
        DocumentLines: preparedLines
      };

      let savedQuote;
      if (selectedQuote.DocEntry) {
        await sapService.updateQuotation(selectedQuote.DocEntry, quoteToSave);
        savedQuote = await sapService.getQuotation(selectedQuote.DocEntry);
        toast.success('Cotação atualizada com sucesso!');
      } else {
        savedQuote = await sapService.createQuotation(quoteToSave);
        toast.success('Cotação criada com sucesso!');
      }

      // Attempt automatic conversion to order after saving if quote is valid
      if (savedQuote && savedQuote.DocEntry) {
        try {
          toast.info('Iniciando geração automática do Pedido de Venda...');
          const createdOrder = await sapService.createOrderFromQuotation({
            ...savedQuote,
            U_Projeto: proj,
            CostingCode4: proj,
            Project: proj,
            ProjectCode: proj,
            DocumentLines: preparedLines
          });
          toast.success('Pedido de Venda criado e Cotação encerrada com sucesso!');

          let orderToPrompt = createdOrder;
          if (!orderToPrompt?.DocEntry && savedQuote?.DocEntry) {
            try {
              const recentOrders = await sapService.getOrders({ top: 5 });
              const match = (recentOrders || []).find((o: any) =>
                (o.DocumentLines || []).some((l: any) => Number(l.BaseEntry) === Number(savedQuote.DocEntry) && Number(l.BaseType) === 23)
              );
              if (match) {
                orderToPrompt = match;
              }
            } catch (findErr) {
              console.warn('Não foi possível localizar o pedido pelo BaseEntry:', findErr);
            }
          }

          if (orderToPrompt) {
            setCreatedOrderData(orderToPrompt);
            setIsDraftInvoicePromptOpen(true);
          }
        } catch (orderErr: any) {
          console.warn('Erro na conversão automática para Pedido de Venda:', orderErr);
          const errDetail = orderErr?.response?.data?.error?.message?.value || orderErr?.message || '';
          toast.warning(`Cotação salva, porém erro ao converter em Pedido: ${errDetail}`);
        }
      }

      fetchQuotations();
      setIsModalOpen(false);
    } catch (error: any) {
      const errDetail = error?.response?.data?.error?.message?.value || error?.message || '';
      toast.error(`Erro ao salvar cotação: ${errDetail}`);
    } finally {
      setIsOrderLoading(false);
      isSavingQuoteRef.current = false;
    }
  };

  const handleGenerateOrder = async () => {
    if (!selectedQuote?.DocEntry) return;
    setIsOrderLoading(true);
    isSavingQuoteRef.current = true;
    try {
      const proj = selectedQuote.CostingCode4 || selectedQuote.U_Projeto || selectedQuote.Project || selectedQuote.ProjectCode || 'BASE';
      const financialProj = resolveSapFinancialProject(proj);
      const createdOrder = await sapService.createOrderFromQuotation({
        ...selectedQuote,
        U_Projeto: proj !== 'BASE' ? proj : undefined,
        CostingCode4: proj,
        Project: financialProj || undefined,
        ProjectCode: financialProj || undefined
      });
      toast.success('Pedido de Venda criado com sucesso! Cotação encerrada.');
      fetchQuotations();
      setIsModalOpen(false);

      let orderToPrompt = createdOrder;
      if (!orderToPrompt?.DocEntry && selectedQuote?.DocEntry) {
        try {
          const recentOrders = await sapService.getOrders({ top: 5 });
          const match = (recentOrders || []).find((o: any) =>
            (o.DocumentLines || []).some((l: any) => Number(l.BaseEntry) === Number(selectedQuote.DocEntry) && Number(l.BaseType) === 23)
          );
          if (match) {
            orderToPrompt = match;
          }
        } catch (findErr) {
          console.warn('Não foi possível localizar o pedido pelo BaseEntry:', findErr);
        }
      }

      if (orderToPrompt) {
        setCreatedOrderData(orderToPrompt);
        setIsDraftInvoicePromptOpen(true);
      }
    } catch (error: any) {
      const errDetail = error?.response?.data?.error?.message?.value || error?.message || '';
      toast.error(`Erro ao gerar pedido: ${errDetail}`);
    } finally {
      setIsOrderLoading(false);
      isSavingQuoteRef.current = false;
    }
  };

  const handleSavePersonnelMeasurement = (lineIdx: number, code: string, personnelTotal: number, measurementData?: any) => {
    setSelectedQuote((prev: any) => {
      if (!prev) return prev;
      const lines = [...(prev.DocumentLines || [])];
      const line = lines[lineIdx];
      if (!line) return prev;
      const currentRentalCost = Number(line.lineRentalCost ?? 0);
      const newPersonnelCost = Number(personnelTotal) || 0;
      const combinedTotal = newPersonnelCost + currentRentalCost;
      const qty = Math.max(1, Number(line.Quantity) || 1);
      const newUnitPrice = combinedTotal > 0 ? (combinedTotal / qty) : (Number(line.Price) || 0);

      lines[lineIdx] = {
        ...line,
        Taxa: '',
        Commission: 0,
        CommissionPercent: 0,
        U_nItem: code,
        U_nITEM: code,
        U_Colaborador: measurementData?.U_Colaborador || line.U_Colaborador || '',
        linePersonnelCost: newPersonnelCost,
        Price: combinedTotal > 0 ? newUnitPrice : line.Price,
        UnitPrice: combinedTotal > 0 ? newUnitPrice : (line.UnitPrice ?? line.Price),
        _persCost: measurementData,
        _personnelCost: measurementData
      };
      return { ...prev, DocumentLines: lines };
    });
    toast.success(`Receita Pessoa (R$ ${personnelTotal.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}) vinculada! Linha atualizada.`);
  };

  const handleSaveRentalMeasurement = (lineIdx: number, code: string, rentalTotal: number, measurementData?: any) => {
    setSelectedQuote((prev: any) => {
      if (!prev) return prev;
      const lines = [...(prev.DocumentLines || [])];
      const line = lines[lineIdx];
      if (!line) return prev;
      const currentPersonnelCost = Number(line.linePersonnelCost ?? 0);
      const newRentalCost = Number(rentalTotal) || 0;
      const combinedTotal = currentPersonnelCost + newRentalCost;
      const qty = Math.max(1, Number(line.Quantity) || 1);
      const newUnitPrice = combinedTotal > 0 ? (combinedTotal / qty) : (Number(line.Price) || 0);

      lines[lineIdx] = {
        ...line,
        Taxa: '',
        Commission: 0,
        CommissionPercent: 0,
        U_ItemLoc: code,
        U_ITEMLOC: code,
        lineRentalCost: newRentalCost,
        _rentCost: measurementData,
        Price: combinedTotal > 0 ? newUnitPrice : line.Price,
        UnitPrice: combinedTotal > 0 ? newUnitPrice : (line.UnitPrice ?? line.Price)
      };
      return { ...prev, DocumentLines: lines };
    });
    toast.success(`Receita Locação (R$ ${rentalTotal.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}) vinculada! Linha atualizada.`);
  };

  const handleAddLine = () => {
    const proj = selectedQuote.CostingCode4 || selectedQuote.U_Projeto || selectedQuote.Project || selectedQuote.ProjectCode || 'BASE';
    const currentLines = selectedQuote?.DocumentLines || [];
    const newIdx = currentLines.length;
    const newLine = {
      ItemCode: '',
      ItemDescription: '',
      Quantity: 1,
      Taxa: '',
      Price: 0,
      UnitPrice: 0,
      CostingCode: 'BR',
      CostingCode2: 'MATRIZ',
      CostingCode3: 'OPER_OFF',
      CostingCode4: proj,
      ProjectCode: resolveSapFinancialProject(proj) || '',
      U_nITEM: '',
      U_ItemLoc: '',
      U_nItem: '',
      DiscountPercent: 0
    };
    setSelectedQuote((prev: any) => ({
      ...prev,
      DocumentLines: [...(prev?.DocumentLines || []), newLine]
    }));
    setLineIndexForLookup(newIdx);
    setIsItemLookupOpen(true);
  };

  const updateLine = (index: number, field: string, value: any) => {
    setSelectedQuote((prev: any) => {
      if (!prev) return prev;
      const newLines = [...(prev.DocumentLines || [])];
      if (newLines[index]) {
        const isTaxaField = field === 'Taxa';
        const taxaVal = isTaxaField ? parseDecimalInput(value) : 0;
        newLines[index] = {
          ...newLines[index],
          [field]: value,
          ...(field === 'CostingCode4' ? { ProjectCode: value } : {}),
          ...(isTaxaField && taxaVal > 0 ? {
            CommisionPercent: taxaVal,
            Commission: taxaVal,
            CommissionPercent: taxaVal,
            U_nItem: '',
            U_nITEM: '',
            U_ItemLoc: '',
            U_ITEMLOC: '',
            linePersonnelCost: 0,
            lineRentalCost: 0
          } : {})
        };
      }
      return { ...prev, DocumentLines: newLines };
    });
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-8"
    >
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center bg-white p-8 border-l-4 border-evo-teal shadow-sm gap-6">
        <div>
          <h2 className="text-3xl font-black tracking-tighter text-evo-dark uppercase">Cotações de Venda</h2>
          <p className="text-[10px] font-bold text-evo-dark/40 uppercase tracking-[0.3em] mt-1">Gestão de ofertas, WO, PO cliente e anexos de comprovação</p>
        </div>
        <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
          {onOpenMeasurements && (
            <Button
              type="button"
              onClick={onOpenMeasurements}
              variant="outline"
              className="h-12 rounded-none border-evo-teal text-evo-teal hover:bg-evo-teal hover:text-white font-black uppercase text-[10px] tracking-widest px-6 shadow-sm flex items-center gap-2"
            >
              <Ruler className="w-4 h-4" />
              Resumo Medições
            </Button>
          )}
          <Button type="button" onClick={handleCreateNew} className="evo-button-primary shadow-xl h-12 px-8">
            Nova Cotação
          </Button>
        </div>
      </div>

      <DocumentListFilterBar
        docNumberLabel="Nº Cotação"
        docNumberPlaceholder="Ex: 1029..."
        clientLabel="Cliente"
        partnerType="customer"
        filters={filters}
        onChangeFilters={setFilters}
        onSearch={handleApplySearch}
        onClear={handleClearSearch}
        onRefresh={() => fetchQuotations(page, appliedFilters, pageSize)}
        isLoading={isLoading}
        statusFilter={statusFilter}
        onChangeStatusFilter={setStatusFilter}
        appliedFiltersSummary={appliedFiltersSummary}
        totalResults={filteredQuotations.length}
      />

      <div className="grid grid-cols-1 gap-6">
        <Card className="evo-card border-none overflow-hidden">
          <Table>
            <TableHeader className="bg-evo-dark">
              <TableRow className="border-none hover:bg-transparent">
                <TableHead className="text-[9px] font-black uppercase tracking-widest text-white/50 px-6">Nº Cotação</TableHead>
                <TableHead className="text-[9px] font-black uppercase tracking-widest text-white/50 px-6">WO (Projeto)</TableHead>
                <TableHead className="text-[9px] font-black uppercase tracking-widest text-white/50 px-6">PO Cliente</TableHead>
                <TableHead className="text-[9px] font-black uppercase tracking-widest text-white/50 px-6">Cód. Cliente</TableHead>
                <TableHead className="text-[9px] font-black uppercase tracking-widest text-white/50 px-6">Nome do Cliente</TableHead>
                <TableHead className="text-[9px] font-black uppercase tracking-widest text-white/50 px-6">Vencimento</TableHead>
                <TableHead className="text-[9px] font-black uppercase tracking-widest text-white/50 px-6">Total</TableHead>
                <TableHead className="text-[9px] font-black uppercase tracking-widest text-white/50 px-6">Status</TableHead>
                <TableHead className="text-[9px] font-black uppercase tracking-widest text-white/50 px-6 text-right">Ações</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow><TableCell colSpan={9} className="text-center py-20 opacity-30 animate-pulse uppercase text-[10px] font-black tracking-widest">Sincronizando com SAP...</TableCell></TableRow>
              ) : filteredQuotations.length === 0 ? (
                <TableRow><TableCell colSpan={9} className="text-center py-20 text-[10px] font-black uppercase tracking-widest opacity-20">Nenhuma cotação encontrada</TableCell></TableRow>
              ) : filteredQuotations.map((q) => {
                const wo = getDocumentWO(q);
                const poCliente = q.NumAtCard || q.U_POCliente || '-';
                return (
                  <TableRow key={q.DocEntry} className="border-evo-bg hover:bg-evo-teal/5 transition-colors group">
                    <TableCell className="px-6 py-5 font-black text-xs text-evo-dark">{q.DocNum || q.DocEntry}</TableCell>
                    <TableCell className="px-6 py-5">
                      <span className="inline-flex items-center gap-1 font-black text-[10px] text-evo-teal bg-evo-teal/10 px-2 py-0.5 border border-evo-teal/20 uppercase tracking-tight">
                        {wo}
                      </span>
                    </TableCell>
                    <TableCell className="px-6 py-5 font-black text-[10px] text-evo-dark uppercase">
                      {poCliente !== '-' ? (
                        <span className="inline-flex items-center gap-1 bg-blue-50 text-blue-700 px-2 py-0.5 border border-blue-200">
                          {poCliente}
                        </span>
                      ) : (
                        <span className="text-evo-dark/30">-</span>
                      )}
                    </TableCell>
                    <TableCell className="px-6 py-5 font-bold text-[10px] uppercase">{q.CardCode}</TableCell>
                    <TableCell className="px-6 py-5 font-bold text-[10px] uppercase truncate max-w-[200px]">{q.CardName || "N/A"}</TableCell>
                    <TableCell className="px-6 py-5 text-[10px] font-bold">{q.DocDueDate ? new Date(q.DocDueDate).toLocaleDateString('pt-BR') : '-'}</TableCell>
                    <TableCell className="px-6 py-5 font-black text-xs text-evo-teal">R$ {Number(q.DocTotal || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</TableCell>
                    <TableCell className="px-6 py-5">
                      <Badge className={`rounded-none text-[8px] font-black uppercase tracking-widest ${q.DocumentStatus === 'bost_Open' || q.DocumentStatus === 'O' ? 'bg-evo-teal/10 text-evo-teal' : 'bg-gray-100 text-gray-500'}`}>
                        {q.DocumentStatus === 'bost_Open' || q.DocumentStatus === 'O' ? 'Aberta' : 'Fechada'}
                      </Badge>
                    </TableCell>
                    <TableCell className="px-6 py-5 text-right">
                      <button onClick={() => handleEdit(q)} className="p-3 hover:bg-evo-dark hover:text-white transition-all rounded-none border border-evo-bg" title="Editar/Visualizar">
                        <Edit className="w-4 h-4" />
                      </button>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>

          {/* Pagination bar */}
          <div className="p-4 bg-white border-t border-evo-bg flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-4 text-xs font-bold text-evo-dark/60">
              <span>Página {page + 1} ({quotations.length} cotações nesta página)</span>
              <div className="flex items-center gap-2">
                <span className="text-[10px] uppercase font-black tracking-widest text-evo-dark/40">Exibir:</span>
                <select
                  value={pageSize}
                  onChange={(e) => handlePageSizeChange(Number(e.target.value))}
                  className="border border-evo-bg bg-white px-2 py-1 text-xs font-bold rounded-none focus:outline-none"
                >
                  <option value={20}>20 por página</option>
                  <option value={50}>50 por página</option>
                  <option value={100}>100 por página</option>
                </select>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => handlePageChange(0)}
                disabled={page === 0 || isLoading}
                className="rounded-none h-9 px-3 text-[10px] uppercase font-black tracking-widest"
                title="Primeira Página"
              >
                <ChevronsLeft className="w-3.5 h-3.5" />
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => handlePageChange(page - 1)}
                disabled={page === 0 || isLoading}
                className="rounded-none h-9 px-4 text-[10px] uppercase font-black tracking-widest flex items-center gap-1"
              >
                <ChevronLeft className="w-3.5 h-3.5" /> Anterior
              </Button>
              <span className="px-3 py-1 bg-evo-dark text-white text-xs font-black min-w-[32px] text-center">
                {page + 1}
              </span>
              <Button
                variant="outline"
                size="sm"
                onClick={() => handlePageChange(page + 1)}
                disabled={!hasMore || quotations.length < pageSize || isLoading}
                className="rounded-none h-9 px-4 text-[10px] uppercase font-black tracking-widest flex items-center gap-1"
              >
                Próxima <ChevronRight className="w-3.5 h-3.5" />
              </Button>
            </div>
          </div>
        </Card>
      </div>

      {/* Main Quotation Modal */}
      <Dialog
        open={isModalOpen}
        onOpenChange={(open) => {
          if (!open) {
            if (isSavingQuoteRef.current) {
              setIsModalOpen(false);
            } else {
              setShowConfirmClose(true);
            }
          } else {
            setIsModalOpen(true);
          }
        }}
      >
        <DialogContent className="w-[98vw] max-w-[98vw] sm:max-w-[98vw] 2xl:max-w-[98vw] h-[95vh] flex flex-col p-0 rounded-none overflow-hidden border-none shadow-2xl">
          <DialogHeader className="bg-evo-dark p-6 sm:p-8 text-white relative shrink-0">
            <div className="absolute top-0 right-0 p-6 flex items-center gap-4 z-10">
              {selectedQuote?.DocEntry && (selectedQuote.DocumentStatus === 'bost_Open' || selectedQuote.DocumentStatus === 'O') && (
                <Button
                  onClick={handleGenerateOrder}
                  disabled={isOrderLoading}
                  className="bg-evo-teal hover:bg-evo-teal/80 text-evo-dark font-black uppercase text-[10px] tracking-widest px-8 rounded-none h-10 shadow-lg"
                >
                  {isOrderLoading ? 'Processando...' : 'Gerar Pedido (Copy To)'}
                  <Zap className="ml-2 w-3 h-3 text-evo-dark" />
                </Button>
              )}
              <Button
                type="button"
                variant="ghost"
                onClick={() => setShowConfirmClose(true)}
                className="text-white hover:bg-white/10 p-2 h-10 w-10 flex items-center justify-center rounded-none"
              >
                <X className="w-6 h-6" />
              </Button>
            </div>
            <DialogTitle className="text-3xl font-black tracking-tighter uppercase pr-48">
              {selectedQuote?.DocEntry ? `Cotação #${selectedQuote.DocNum || selectedQuote.DocEntry}` : 'Nova Cotação'}
            </DialogTitle>
            <p className="text-[10px] font-bold text-white/40 uppercase tracking-[0.4em] mt-1">Detalhamento, WO, PO do Cliente, Itens e Comprovações em Anexo</p>
          </DialogHeader>

          <div className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8 bg-evo-bg/30">
            {selectedQuote && (
              <div className="space-y-8">
                {/* Header Inputs */}
                <div className="grid grid-cols-1 md:grid-cols-5 gap-6 bg-white p-8 border border-evo-bg shadow-sm">
                  <div className="space-y-2">
                    <label className="text-[10px] font-black uppercase tracking-widest text-evo-dark/40">Código do Cliente</label>
                    <div className="flex gap-1">
                      <Input
                        value={selectedQuote.CardCode}
                        onChange={(e) => setSelectedQuote({ ...selectedQuote, CardCode: e.target.value })}
                        className="rounded-none border-2 border-evo-dark/10 focus:border-evo-teal h-11 uppercase font-bold flex-1"
                        placeholder="EX: C20000"
                      />
                      <Button
                        type="button"
                        variant="outline"
                        className="rounded-none h-11 w-11 p-0 border-2 border-evo-dark/10 shrink-0"
                        onClick={() => setIsBPLookupOpen(true)}
                        title="Buscar Cliente"
                      >
                        <Search className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                  <div className="space-y-2 md:col-span-2">
                    <label className="text-[10px] font-black uppercase tracking-widest text-evo-dark/40">Nome do Cliente</label>
                    <Input
                      value={selectedQuote.CardName || ""}
                      onChange={(e) => setSelectedQuote({ ...selectedQuote, CardName: e.target.value })}
                      placeholder="Nome do Cliente"
                      className="rounded-none border-2 border-evo-dark/10 h-11 font-bold"
                    />
                  </div>
                  <div className="space-y-2">
                    <div className="flex justify-between items-center">
                      <label className="text-[10px] font-black uppercase tracking-widest text-evo-dark/40">WO (Projeto)</label>
                      <span className="text-[8px] font-bold text-evo-teal uppercase">Dimensão 4</span>
                    </div>
                    <div className="flex gap-1">
                      <Input
                        value={selectedQuote.CostingCode4 || selectedQuote.U_Projeto || selectedQuote.Project || selectedQuote.ProjectCode || ""}
                        onChange={(e) => {
                          const val = e.target.value.toUpperCase();
                          setSelectedQuote((prev: any) => {
                            if (!prev) return prev;
                            const updatedLines = (prev.DocumentLines || []).map((l: any) => ({
                              ...l,
                              CostingCode4: val,
                              ProjectCode: val
                            }));
                            return {
                              ...prev,
                              U_Projeto: val,
                              Project: val,
                              ProjectCode: val,
                              CostingCode4: val,
                              DocumentLines: updatedLines
                            };
                          });
                        }}
                        placeholder="EX: WO 2040 OU PROJETO"
                        className="rounded-none border-2 border-evo-dark/10 focus:border-evo-teal h-11 uppercase font-bold text-evo-teal flex-1"
                      />
                      <Button
                        type="button"
                        variant="outline"
                        className="rounded-none h-11 w-11 p-0 border-2 border-evo-dark/10 shrink-0 hover:bg-evo-dark hover:text-white"
                        onClick={() => setIsProjectLookupOpen(true)}
                        title="Pesquisar Projeto / WO"
                      >
                        <Search className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-black uppercase tracking-widest text-evo-dark/40">PO do Cliente</label>
                    <Input
                      value={selectedQuote.NumAtCard || selectedQuote.U_POCliente || ""}
                      onChange={(e) => {
                        const val = e.target.value;
                        setSelectedQuote({
                          ...selectedQuote,
                          NumAtCard: val,
                          U_POCliente: val
                        });
                      }}
                      placeholder="EX: PO-987654"
                      className="rounded-none border-2 border-evo-dark/10 focus:border-evo-teal h-11 uppercase font-bold text-blue-700"
                    />
                  </div>
                  <div className="space-y-2 md:col-span-2">
                    <label className="text-[10px] font-black uppercase tracking-widest text-evo-dark/40">Data de Vencimento</label>
                    <Input
                      type="date"
                      value={selectedQuote.DocDueDate ? selectedQuote.DocDueDate.split('T')[0] : ""}
                      onChange={(e) => setSelectedQuote({ ...selectedQuote, DocDueDate: e.target.value })}
                      className="rounded-none border-2 border-evo-dark/10 focus:border-evo-teal h-11 font-bold"
                    />
                  </div>
                </div>

                {/* Section for Attachments (PO Cliente, Cotação Qualitech, Email de Aprovação) */}
                <DocumentAttachmentsSection
                  documentType="quotation"
                  docId={selectedQuote.DocEntry || 'draft'}
                />

                <div className="space-y-4">
                  <div className="flex justify-between items-end px-2">
                    <div>
                      <h3 className="text-sm font-black uppercase tracking-widest">Linhas da Cotação</h3>
                      <p className="text-[9px] font-bold text-evo-dark/30 uppercase tracking-widest">Total de Itens: {selectedQuote.DocumentLines?.length || 0}</p>
                    </div>
                    <Button onClick={handleAddLine} variant="outline" size="sm" className="rounded-none uppercase text-[9px] font-black border-2 h-9 px-6 hover:bg-evo-dark hover:text-white transition-all">Adicionar Item</Button>
                  </div>

                  <div className="border border-evo-dark/10 overflow-x-auto bg-white shadow-lg">
                    <Table className="min-w-[1380px] w-full">
                      <TableHeader className="bg-evo-dark">
                        <TableRow className="border-none hover:bg-transparent">
                          <TableHead className="text-[9px] font-black uppercase px-3 py-4 text-white/60 min-w-[220px]">Item / Descrição</TableHead>
                          <TableHead className="text-[9px] font-black uppercase px-2 py-4 text-white/60 min-w-[70px] w-[70px] text-center">Quant.</TableHead>
                          <TableHead className="text-[9px] font-black uppercase px-2 py-4 text-white/60 min-w-[95px] w-[95px] text-center">Taxa</TableHead>
                          <TableHead className="text-[9px] font-black uppercase px-2 py-4 text-white/60 min-w-[135px] w-[135px] text-center">Valor Unit.</TableHead>
                          <TableHead className="text-[9px] font-black uppercase px-2 py-4 text-white/60 min-w-[75px] w-[75px] text-center">Desc. %</TableHead>
                          <TableHead className="text-[9px] font-black uppercase px-2 py-4 text-white/60 min-w-[125px] w-[125px]">País (Dim 1)</TableHead>
                          <TableHead className="text-[9px] font-black uppercase px-2 py-4 text-white/60 min-w-[130px] w-[130px]">Empresa (Dim 2)</TableHead>
                          <TableHead className="text-[9px] font-black uppercase px-2 py-4 text-white/60 min-w-[140px] w-[140px]">Unidade (Dim 3)</TableHead>
                          <TableHead className="text-[9px] font-black uppercase px-2 py-4 text-white/60 min-w-[150px] w-[150px]">Projeto / WO (Dim 4)</TableHead>
                          <TableHead className="text-[9px] font-black uppercase px-2 py-4 text-white/60 min-w-[170px]">Receitas (Pessoal / Locação)</TableHead>
                          <TableHead className="text-[9px] font-black uppercase px-2 py-4 text-white/70 min-w-[115px] text-right" title="Taxas calculadas sobre a linha">Taxas (Calc.)</TableHead>
                          <TableHead className="text-[9px] font-black uppercase px-3 py-4 text-white/70 min-w-[130px] text-right" title="Total Geral da linha incluindo Base + Taxas">Total Linha</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {selectedQuote.DocumentLines.map((line: any, idx: number) => {
                          const qty = Number(line.Quantity) || 0;
                          const unitPrice = Number(line.Price ?? line.UnitPrice ?? 0);
                          const lineDiscPct = Number(line.DiscountPercent) || 0;
                          const hasTaxa = line.Taxa !== undefined && line.Taxa !== null && String(line.Taxa).trim() !== '' && parseDecimalInput(line.Taxa) > 0;
                          const taxaVal = hasTaxa ? parseDecimalInput(line.Taxa) : 0;
                          const baseAmount = unitPrice * qty;
                          const taxaAmount = hasTaxa ? (baseAmount * (taxaVal / 100)) : 0;
                          const baseLineCalc = baseAmount + taxaAmount;
                          const lineTotalCalc = baseLineCalc * (1 - lineDiscPct / 100);
                          const hasPersMeasurement = Number(line.linePersonnelCost) > 0;
                          const hasRentalMeasurement = Number(line.lineRentalCost) > 0;

                          return (
                            <TableRow key={idx} className="border-evo-bg hover:bg-evo-teal/5 transition-colors">
                              <TableCell className="px-3 py-4 min-w-[220px]">
                                <div className="space-y-1.5">
                                  <div className="flex gap-1.5">
                                    <Input
                                      value={line.ItemCode || ''}
                                      onChange={(e) => updateLine(idx, 'ItemCode', e.target.value)}
                                      onClick={() => {
                                        setLineIndexForLookup(idx);
                                        setIsItemLookupOpen(true);
                                      }}
                                      className="h-9 rounded-none text-xs border-evo-bg bg-white font-bold text-evo-dark flex-1 cursor-pointer min-w-[100px]"
                                      placeholder="CÓDIGO (EX: ITEM-001)"
                                      title="Clique para pesquisar itens no SAP"
                                    />
                                    <Button
                                      size="sm"
                                      variant="outline"
                                      className="h-9 w-9 p-0 rounded-none border-evo-bg hover:bg-evo-dark hover:text-white shrink-0"
                                      onClick={() => {
                                        setLineIndexForLookup(idx);
                                        setIsItemLookupOpen(true);
                                      }}
                                      title="Pesquisar Item no SAP"
                                    >
                                      <Search className="w-3.5 h-3.5" />
                                    </Button>
                                  </div>
                                  <div className="space-y-1">
                                    <Input
                                      value={line.ItemDescription || line.ItemName || line.Dscription || ''}
                                      onChange={(e) => {
                                        const val = e.target.value;
                                        updateLine(idx, 'ItemDescription', val);
                                        updateLine(idx, 'ItemName', val);
                                        updateLine(idx, 'Dscription', val);
                                      }}
                                      onClick={() => {
                                        if (!line.ItemCode) {
                                          setLineIndexForLookup(idx);
                                          setIsItemLookupOpen(true);
                                        }
                                      }}
                                      className="h-8 rounded-none text-xs border-evo-bg bg-white font-semibold text-evo-dark focus:border-evo-teal w-full"
                                      placeholder="Descrição do item ou serviço..."
                                      title={line.ItemDescription || line.ItemName || line.Dscription || ''}
                                    />
                                    {(line.ItemDescription || line.ItemName || line.Dscription) && (
                                      <p className="text-[9px] font-bold text-evo-teal uppercase tracking-tight bg-evo-teal/5 px-2 py-0.5 border-l-2 border-evo-teal break-words">
                                        {line.ItemDescription || line.ItemName || line.Dscription}
                                      </p>
                                    )}
                                  </div>
                                </div>
                              </TableCell>

                              {/* Quantidade */}
                              <TableCell className="px-2 py-4 min-w-[70px] w-[70px]">
                                <DecimalInput
                                  value={Number(line.Quantity) || 0}
                                  onChange={(val) => updateLine(idx, 'Quantity', val)}
                                  allowTimeFormat={false}
                                  placeholder="1"
                                  className="h-10 rounded-none text-xs border-evo-bg text-center font-black w-full"
                                />
                              </TableCell>

                              {/* Taxa */}
                              <TableCell className="px-2 py-4 min-w-[95px] w-[95px]">
                                <div className="relative w-full">
                                  <Input
                                    type="text"
                                    inputMode="decimal"
                                    value={line.Taxa !== undefined && line.Taxa !== null ? String(line.Taxa).replace('.', ',') : ''}
                                    onChange={(e) => {
                                      const raw = e.target.value;
                                      if (raw === '') {
                                        updateLine(idx, 'Taxa', '');
                                        return;
                                      }
                                      if (/^[-0-9.,]*$/.test(raw)) {
                                        updateLine(idx, 'Taxa', raw);
                                      }
                                    }}
                                    placeholder="0%"
                                    className="h-10 rounded-none text-xs border-evo-bg text-center font-bold w-full bg-white pr-5"
                                    title="Taxa percentual aplicada sobre o valor unitário: (Valor Unit. * Taxa%) * Quant."
                                  />
                                  {line.Taxa !== undefined && line.Taxa !== null && String(line.Taxa).trim() !== '' && (
                                    <span className="absolute right-1.5 top-1/2 -translate-y-1/2 text-[10px] font-black text-evo-teal pointer-events-none">%</span>
                                  )}
                                </div>
                              </TableCell>

                              {/* Valor Unitário */}
                              <TableCell className="px-2 py-4 min-w-[135px] w-[135px]">
                                <div className="relative w-full">
                                  <span className="absolute left-2 top-1/2 -translate-y-1/2 text-[10px] font-black text-evo-dark/40 z-10 pointer-events-none">R$</span>
                                  <DecimalInput
                                    value={Number(line.Price ?? line.UnitPrice ?? 0)}
                                    onChange={(val) => {
                                      updateLine(idx, 'Price', val);
                                      updateLine(idx, 'UnitPrice', val);
                                    }}
                                    allowTimeFormat={false}
                                    placeholder="0,00"
                                    className="h-10 rounded-none text-xs border-evo-bg pl-7 pr-2 text-right font-bold w-full focus:border-evo-teal bg-white"
                                  />
                                </div>
                              </TableCell>

                              {/* Desconto % */}
                              <TableCell className="px-2 py-4 min-w-[75px] w-[75px]">
                                <div className="relative w-full">
                                  <Input
                                    type="number"
                                    min="0"
                                    max="100"
                                    step="0.5"
                                    value={line.DiscountPercent ?? 0}
                                    onChange={(e) => updateLine(idx, 'DiscountPercent', Math.min(100, Math.max(0, parseFloat(e.target.value) || 0)))}
                                    className="h-10 rounded-none text-xs border-evo-bg text-center font-bold w-full"
                                    placeholder="0%"
                                  />
                                </div>
                              </TableCell>
                              {/* Dim 1: País (CostingCode) */}
                              <TableCell className="px-2 py-4 min-w-[125px] w-[125px]">
                                <select
                                  value={line.CostingCode || 'BR'}
                                  onChange={(e) => updateLine(idx, 'CostingCode', e.target.value)}
                                  className="h-10 w-full rounded-none text-[10px] font-bold border border-evo-bg bg-white px-2 uppercase"
                                  title="Dimensão 1: País (CostingCode)"
                                >
                                  {!costCenters.some(cc => Number(cc.InWhichDimension) === 1 && cc.FactorCode === 'BR') && (
                                    <option value="BR">BR - Brasil</option>
                                  )}
                                  {costCenters.filter(cc => Number(cc.InWhichDimension) === 1).map((cc) => (
                                    <option key={cc.FactorCode} value={cc.FactorCode}>
                                      {cc.FactorCode} - {cc.FactorDescription}
                                    </option>
                                  ))}
                                  {line.CostingCode && !['BR', ...costCenters.filter(cc => Number(cc.InWhichDimension) === 1).map(c => c.FactorCode)].includes(line.CostingCode) && (
                                    <option value={line.CostingCode}>{line.CostingCode}</option>
                                  )}
                                </select>
                              </TableCell>

                              {/* Dim 2: Empresa (CostingCode2) */}
                              <TableCell className="px-2 py-4 min-w-[130px] w-[130px]">
                                <select
                                  value={line.CostingCode2 || 'MATRIZ'}
                                  onChange={(e) => updateLine(idx, 'CostingCode2', e.target.value)}
                                  className="h-10 w-full rounded-none text-[10px] font-bold border border-evo-bg bg-white px-2 uppercase"
                                  title="Dimensão 2: Empresa (CostingCode2)"
                                >
                                  {!costCenters.some(cc => Number(cc.InWhichDimension) === 2 && cc.FactorCode === 'MATRIZ') && (
                                    <option value="MATRIZ">MATRIZ - Qualitech Matriz</option>
                                  )}
                                  {costCenters.filter(cc => Number(cc.InWhichDimension) === 2).map((cc) => (
                                    <option key={cc.FactorCode} value={cc.FactorCode}>
                                      {cc.FactorCode} - {cc.FactorDescription}
                                    </option>
                                  ))}
                                  {line.CostingCode2 && !['MATRIZ', ...costCenters.filter(cc => Number(cc.InWhichDimension) === 2).map(c => c.FactorCode)].includes(line.CostingCode2) && (
                                    <option value={line.CostingCode2}>{line.CostingCode2}</option>
                                  )}
                                </select>
                              </TableCell>

                              {/* Dim 3: Unidade / Operação (CostingCode3) */}
                              <TableCell className="px-2 py-4 min-w-[140px] w-[140px]">
                                <select
                                  value={line.CostingCode3 || 'OPER_OFF'}
                                  onChange={(e) => updateLine(idx, 'CostingCode3', e.target.value)}
                                  className="h-10 w-full rounded-none text-[10px] font-bold border border-evo-bg bg-white px-2 uppercase"
                                  title="Dimensão 3: Unidade / Operação (CostingCode3)"
                                >
                                  {!costCenters.some(cc => Number(cc.InWhichDimension) === 3 && cc.FactorCode === 'OPER_OFF') && (
                                    <option value="OPER_OFF">OPER_OFF - Operações Offshore</option>
                                  )}
                                  {costCenters.filter(cc => Number(cc.InWhichDimension) === 3).map((cc) => (
                                    <option key={cc.FactorCode} value={cc.FactorCode}>
                                      {cc.FactorCode} - {cc.FactorDescription}
                                    </option>
                                  ))}
                                  {line.CostingCode3 && !['OPER_OFF', ...costCenters.filter(cc => Number(cc.InWhichDimension) === 3).map(c => c.FactorCode)].includes(line.CostingCode3) && (
                                    <option value={line.CostingCode3}>{line.CostingCode3}</option>
                                  )}
                                </select>
                              </TableCell>

                              {/* Dim 4: Projeto / WO (CostingCode4) */}
                              <TableCell className="px-2 py-4 min-w-[150px] w-[150px]">
                                <select
                                  value={line.CostingCode4 || line.ProjectCode || selectedQuote.CostingCode4 || selectedQuote.U_Projeto || 'BASE'}
                                  onChange={(e) => {
                                    const val = e.target.value;
                                    setSelectedQuote((prev: any) => {
                                      if (!prev) return prev;
                                      const newLines = [...(prev.DocumentLines || [])];
                                      if (newLines[idx]) {
                                        newLines[idx] = {
                                          ...newLines[idx],
                                          CostingCode4: val,
                                          ProjectCode: val
                                        };
                                      }
                                      return { ...prev, DocumentLines: newLines };
                                    });
                                  }}
                                  className="h-10 w-full rounded-none text-[10px] font-bold border border-evo-bg bg-white px-2 uppercase"
                                  title="Dimensão 4: Projeto / WO (CostingCode4)"
                                >
                                  <option value="">Nenhum Projeto</option>
                                  {projects.map((p) => (
                                    <option key={p.Code} value={p.Code}>
                                      {p.Code} - {p.Name}
                                    </option>
                                  ))}
                                  {line.CostingCode4 && !projects.some(p => p.Code === line.CostingCode4) && (
                                    <option value={line.CostingCode4}>{line.CostingCode4}</option>
                                  )}
                                </select>
                              </TableCell>
                              <TableCell className="px-2 py-4 min-w-[170px] w-[170px]">
                                {(() => {
                                  const taxaNum = line.Taxa !== undefined && line.Taxa !== null && String(line.Taxa).trim() !== ''
                                    ? parseDecimalInput(line.Taxa)
                                    : (Number(line.CommisionPercent ?? line.CommissionPercent ?? line.Commission) || 0);
                                  const hasTaxa = taxaNum > 0;
                                  const nItemVal = hasTaxa ? '' : (line.U_nItem || line.U_nITEM);
                                  const itemLocVal = hasTaxa ? '' : (line.U_ItemLoc || line.U_ITEMLOC);
                                  return (
                                    <div className="space-y-1.5">
                                      <div className="flex items-center gap-6">
                                        <div className="flex flex-col gap-1">
                                          <span className="text-[8px] font-black text-evo-dark/30 uppercase tracking-tighter">Pessoal</span>
                                          <div className="flex items-center gap-2">
                                            <Button
                                              size="sm"
                                              variant="ghost"
                                              disabled={hasTaxa}
                                              className={`h-8 w-8 p-0 border rounded-none transition-all ${hasTaxa
                                                  ? 'bg-slate-50 border-slate-200 text-slate-300 cursor-not-allowed'
                                                  : nItemVal
                                                    ? 'bg-evo-teal/20 border-evo-teal text-evo-teal'
                                                    : 'bg-rose-50 border-rose-200 text-rose-500 hover:bg-rose-100'
                                                }`}
                                              onClick={() => {
                                                if (hasTaxa) {
                                                  toast.info('Item com taxa aplicada: receitas de pessoal e locação não se aplicam a esta linha.');
                                                  return;
                                                }
                                                setActiveLineIndex(idx);
                                                setIsPersCostModalOpen(true);
                                              }}
                                              title={hasTaxa ? 'Item tarifado por taxa de comissão' : nItemVal ? `Custo de pessoal #${nItemVal}` : 'Lançar custo de pessoal individual'}
                                            >
                                              <User className="w-3.5 h-3.5" />
                                            </Button>
                                            <span className={`text-[9px] font-black uppercase font-mono ${hasTaxa ? 'text-slate-400' : nItemVal ? 'text-evo-teal' : 'text-rose-400'}`}>
                                              {nItemVal ? `#${nItemVal}` : 'S/ RECEITA'}
                                            </span>
                                          </div>
                                        </div>

                                        <div className="w-[1px] h-8 bg-evo-bg" />

                                        <div className="flex flex-col gap-1">
                                          <span className="text-[8px] font-black text-evo-dark/30 uppercase tracking-tighter">Locação</span>
                                          <div className="flex items-center gap-2">
                                            <Button
                                              size="sm"
                                              variant="ghost"
                                              disabled={hasTaxa}
                                              className={`h-8 w-8 p-0 border rounded-none transition-all ${hasTaxa
                                                  ? 'bg-slate-50 border-slate-200 text-slate-300 cursor-not-allowed'
                                                  : itemLocVal
                                                    ? 'bg-indigo-100 border-indigo-400 text-indigo-700'
                                                    : 'bg-indigo-50 border-indigo-200 text-indigo-500 hover:bg-indigo-100'
                                                }`}
                                              onClick={() => {
                                                if (hasTaxa) {
                                                  toast.info('Item com taxa aplicada: receitas de pessoal e locação não se aplicam a esta linha.');
                                                  return;
                                                }
                                                setActiveLineIndex(idx);
                                                setIsRentalCostModalOpen(true);
                                              }}
                                              title={hasTaxa ? 'Item tarifado por taxa de comissão' : itemLocVal ? `Custo de locação #${itemLocVal}` : 'Lançar custo de locação individual'}
                                            >
                                              <Truck className="w-3.5 h-3.5" />
                                            </Button>
                                            <span className={`text-[9px] font-black uppercase font-mono ${hasTaxa ? 'text-slate-400' : itemLocVal ? 'text-indigo-600' : 'text-indigo-400'}`}>
                                              {itemLocVal ? `#${itemLocVal}` : 'S/ RECEITA'}
                                            </span>
                                          </div>
                                        </div>
                                      </div>

                                      {(hasPersMeasurement || hasRentalMeasurement) && (
                                        <div className="text-[8px] font-bold text-slate-500 font-mono flex items-center gap-2 bg-slate-50 p-1 border border-slate-200">
                                          <span>Medição:</span>
                                          {hasPersMeasurement && (
                                            <span className="text-teal-700">Pessoal: R$ {Number(line.linePersonnelCost).toFixed(2)}</span>
                                          )}
                                          {hasPersMeasurement && hasRentalMeasurement && <span>+</span>}
                                          {hasRentalMeasurement && (
                                            <span className="text-indigo-700">Locação: R$ {Number(line.lineRentalCost).toFixed(2)}</span>
                                          )}
                                        </div>
                                      )}
                                    </div>
                                  );
                                })()}
                              </TableCell>
                              <TableCell className="px-2 py-4 font-black text-xs text-right text-evo-teal bg-evo-teal/5 min-w-[115px] w-[115px]">
                                <div>
                                  R$ {taxaAmount.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                  {hasTaxa ? (
                                    <span className="block text-[8px] font-bold text-evo-dark/60 font-mono">
                                      (Taxa {taxaVal}%)
                                    </span>
                                  ) : (
                                    <span className="block text-[8px] font-bold text-slate-400 font-mono">-</span>
                                  )}
                                </div>
                              </TableCell>
                              <TableCell className="px-3 py-4 font-black text-sm text-right text-evo-dark bg-evo-bg/10 min-w-[130px] w-[130px]">
                                <div>
                                  R$ {lineTotalCalc.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                  {hasTaxa && (
                                    <span className="block text-[8px] font-bold text-evo-teal font-mono">
                                      (R$ {baseAmount.toLocaleString('pt-BR', { minimumFractionDigits: 0 })} + R$ {taxaAmount.toLocaleString('pt-BR', { minimumFractionDigits: 0 })})
                                    </span>
                                  )}
                                  {lineDiscPct > 0 && (
                                    <span className="block text-[9px] font-bold text-rose-500 font-mono">
                                      (-{lineDiscPct}%)
                                    </span>
                                  )}
                                </div>
                              </TableCell>
                            </TableRow>
                          );
                        })}
                      </TableBody>
                    </Table>
                  </div>
                </div>

                {/* Resumo Financeiro & Lançamento de Descontos do Documento */}
                {(() => {
                  const quoteSubtotal = (selectedQuote.DocumentLines || []).reduce((acc: number, l: any) => {
                    const qty = Number(l.Quantity) || 0;
                    const price = Number(l.Price ?? l.UnitPrice ?? 0);
                    const lineDisc = Number(l.DiscountPercent) || 0;
                    const hasTaxa = l.Taxa !== undefined && l.Taxa !== null && String(l.Taxa).trim() !== '' && parseDecimalInput(l.Taxa) > 0;
                    const taxaVal = hasTaxa ? parseDecimalInput(l.Taxa) : 0;
                    const baseAmount = price * qty;
                    const taxaAmount = hasTaxa ? (baseAmount * (taxaVal / 100)) : 0;
                    const baseCalc = baseAmount + taxaAmount;
                    return acc + (baseCalc * (1 - lineDisc / 100));
                  }, 0);

                  const quoteDiscPct = Number(selectedQuote.DiscountPercent) || 0;
                  const quoteDiscVal = (selectedQuote.TotalDiscount !== undefined && Number(selectedQuote.TotalDiscount) > 0 && quoteDiscPct === 0)
                    ? Number(selectedQuote.TotalDiscount)
                    : (quoteSubtotal * (quoteDiscPct / 100));
                  const quoteTotal = Math.max(0, quoteSubtotal - quoteDiscVal);

                  return (
                    <div className="bg-white border-2 border-evo-dark/10 p-6 space-y-4 shadow-sm">
                      <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-3 border-b border-evo-bg pb-3">
                        <div>
                          <div className="flex items-center gap-2">
                            <h4 className="text-xs font-black uppercase tracking-widest text-evo-dark">Lançamento de Desconto & Resumo Financeiro</h4>
                            <span className="px-2 py-0.5 bg-emerald-100 text-emerald-800 text-[9px] font-black uppercase tracking-tighter">Proposta / Pedido</span>
                          </div>
                          <p className="text-[9px] font-bold text-evo-dark/40 uppercase">Preencha o percentual ou valor de desconto aplicado nesta cotação para refletir na proposta e draft</p>
                        </div>
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="text-[9px] font-black uppercase text-evo-dark/40 mr-1">Atalhos:</span>
                          {[0, 3, 5, 8, 10, 15].map((pct) => (
                            <Button
                              key={pct}
                              type="button"
                              size="sm"
                              variant="outline"
                              className={`h-7 px-2.5 text-[9px] font-black rounded-none border transition-all ${quoteDiscPct === pct
                                  ? 'bg-evo-teal text-white border-evo-teal shadow-sm'
                                  : 'border-evo-bg hover:bg-evo-dark hover:text-white'
                                }`}
                              onClick={() => {
                                const val = (quoteSubtotal * pct) / 100;
                                setSelectedQuote({
                                  ...selectedQuote,
                                  DiscountPercent: pct,
                                  TotalDiscount: val,
                                  DocTotal: Math.max(0, quoteSubtotal - val)
                                });
                              }}
                            >
                              {pct === 0 ? 'Sem Desconto' : `${pct}%`}
                            </Button>
                          ))}
                        </div>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 items-center">
                        <div className="p-3 bg-evo-bg/20 border border-evo-bg">
                          <span className="text-[9px] font-black uppercase text-evo-dark/40 block">Subtotal dos Itens</span>
                          <span className="text-lg font-black text-evo-dark font-mono">
                            R$ {quoteSubtotal.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                          </span>
                        </div>

                        <div className="space-y-1">
                          <div className="flex justify-between items-center">
                            <Label className="text-[9px] font-black uppercase text-evo-dark/60">Desconto do Documento (%)</Label>
                            <span className="text-[8px] font-bold text-evo-teal">Percentual</span>
                          </div>
                          <div className="relative">
                            <Input
                              type="number"
                              step="0.1"
                              min="0"
                              max="100"
                              value={selectedQuote.DiscountPercent ?? 0}
                              onChange={(e) => {
                                const pct = Math.min(100, Math.max(0, parseFloat(e.target.value) || 0));
                                const val = (quoteSubtotal * pct) / 100;
                                setSelectedQuote({
                                  ...selectedQuote,
                                  DiscountPercent: pct,
                                  TotalDiscount: val,
                                  DocTotal: Math.max(0, quoteSubtotal - val)
                                });
                              }}
                              className="rounded-none h-10 border-evo-bg font-bold pr-8"
                              placeholder="0.0"
                            />
                            <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-black text-evo-dark/40">%</span>
                          </div>
                        </div>

                        <div className="space-y-1">
                          <div className="flex justify-between items-center">
                            <Label className="text-[9px] font-black uppercase text-evo-dark/60">Desconto do Documento (R$)</Label>
                            <span className="text-[8px] font-bold text-rose-500">Valor em Moeda</span>
                          </div>
                          <div className="relative">
                            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-black text-evo-dark/40">R$</span>
                            <Input
                              type="number"
                              step="0.01"
                              min="0"
                              value={quoteDiscVal > 0 ? quoteDiscVal : ''}
                              onChange={(e) => {
                                const val = Math.max(0, parseFloat(e.target.value) || 0);
                                const pct = quoteSubtotal > 0 ? (val / quoteSubtotal) * 100 : 0;
                                setSelectedQuote({
                                  ...selectedQuote,
                                  DiscountPercent: Math.round(pct * 100) / 100,
                                  TotalDiscount: val,
                                  DocTotal: Math.max(0, quoteSubtotal - val)
                                });
                              }}
                              className="rounded-none h-10 border-evo-bg font-bold pl-8 text-rose-600 font-mono"
                              placeholder="0,00"
                            />
                          </div>
                        </div>

                        <div className="p-3 bg-evo-dark text-white border-l-4 border-evo-teal shadow-md">
                          <span className="text-[9px] font-black uppercase text-white/50 block">Total Geral Líquido</span>
                          <span className="text-xl font-black text-evo-teal font-mono">
                            R$ {quoteTotal.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })()}

                <div className="space-y-2">
                  <label className="text-[10px] font-black uppercase tracking-widest text-evo-dark/40">Observações</label>
                  <textarea
                    value={selectedQuote.Comments || ""}
                    onChange={(e) => setSelectedQuote({ ...selectedQuote, Comments: e.target.value })}
                    className="w-full min-h-[100px] p-4 rounded-none border-2 border-evo-dark/10 focus:border-evo-teal transition-colors text-sm"
                  />
                </div>
              </div>
            )}
          </div>

          <div className="bg-white p-8 border-t border-evo-dark/10 flex justify-end gap-4 shadow-2xl shrink-0">
            <Button variant="outline" onClick={() => setShowConfirmClose(true)} className="rounded-none uppercase text-[10px] font-black border-2 px-10">Fechar</Button>
            <Button
              onClick={handleSaveQuotation}
              disabled={isOrderLoading}
              className="evo-button-primary rounded-none px-12 h-12 shadow-lg"
            >
              {isOrderLoading ? 'Gravando e Gerando Pedido...' : 'Gravar e Gerar Pedido'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <ConfirmCloseModal
        isOpen={showConfirmClose}
        onConfirm={() => {
          setShowConfirmClose(false);
          setIsModalOpen(false);
        }}
        onCancel={() => setShowConfirmClose(false)}
      />

      {/* Item Lookup Dialog */}
      <LookupDialog
        isOpen={isItemLookupOpen}
        onClose={() => setIsItemLookupOpen(false)}
        title="Pesquisar Item"
        placeholder="Digite o código ou nome do item..."
        onSelect={async (item) => {
          if (lineIndexForLookup !== null) {
            const targetIdx = lineIndexForLookup;
            const desc = item.ItemName || item.ItemDescription || '';

            // Check PriceList 1 in itemPrices if already attached, or query SAP PriceLists(1)
            let unitPrice = 0;
            let foundPrice = false;

            if (Array.isArray(item.ItemPrices)) {
              const p1 = item.ItemPrices.find((p: any) => Number(p.PriceList) === 1);
              if (p1 && Number(p1.Price) > 0) {
                unitPrice = Number(p1.Price);
                foundPrice = true;
              }
            }

            if (!foundPrice && item.ItemCode) {
              try {
                const priceInfo = await sapService.getItemPriceList1(item.ItemCode);
                if (priceInfo.foundInList1 && Number(priceInfo.price) > 0) {
                  unitPrice = Number(priceInfo.price);
                  foundPrice = true;
                }
              } catch (e) {
                console.warn('Erro ao consultar preço da Lista 1:', e);
              }
            }

            if (!foundPrice || unitPrice === 0) {
              toast.warning(`Atenção: O item "${item.ItemCode} - ${desc}" não consta na Lista de Preço padrão (Lista 1) ou possui valor zerado.`, {
                duration: 6000
              });
            } else {
              toast.success(`Item "${item.ItemCode}" selecionado com preço da Lista de Preço 1: R$ ${unitPrice.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`);
            }

            setSelectedQuote((prev: any) => {
              if (!prev) return prev;
              const newLines = [...(prev.DocumentLines || [])];
              if (targetIdx >= 0 && targetIdx < newLines.length) {
                const proj = prev.CostingCode4 || prev.U_Projeto || prev.Project || prev.ProjectCode || 'BASE';
                newLines[targetIdx] = {
                  ...newLines[targetIdx],
                  ItemCode: item.ItemCode,
                  ItemDescription: desc,
                  ItemName: desc,
                  Dscription: desc,
                  Price: unitPrice,
                  UnitPrice: unitPrice,
                  CostingCode4: newLines[targetIdx].CostingCode4 || proj,
                  ProjectCode: resolveSapFinancialProject(newLines[targetIdx].ProjectCode) || resolveSapFinancialProject(proj) || ''
                };
              }
              return { ...prev, DocumentLines: newLines };
            });
          }
          setIsItemLookupOpen(false);
        }}
        searchFn={sapService.getItems}
        renderItem={(item) => (
          <div className="flex flex-col sm:flex-row sm:justify-between sm:items-start gap-2 w-full">
            <span className="font-black text-xs text-evo-teal shrink-0">{item.ItemCode}</span>
            <span className="text-[11px] font-bold text-evo-dark uppercase whitespace-normal break-words leading-snug sm:text-right">{item.ItemName}</span>
          </div>
        )}
      />

      {/* Business Partner (Customer) Lookup Dialog */}
      <LookupDialog
        isOpen={isBPLookupOpen}
        onClose={() => setIsBPLookupOpen(false)}
        title="Pesquisar Cliente"
        placeholder="Digite o código ou razão social do cliente..."
        onSelect={(bp) => {
          setSelectedQuote((prev: any) => {
            if (!prev) return prev;
            return {
              ...prev,
              CardCode: bp.CardCode,
              CardName: bp.CardName
            };
          });
          setIsBPLookupOpen(false);
        }}
        searchFn={sapService.getCustomers}
        renderItem={(bp) => (
          <div className="flex justify-between items-center w-full">
            <span className="font-black text-xs">{bp.CardCode}</span>
            <span className="text-[10px] font-bold text-evo-dark/40 uppercase truncate max-w-[250px]">{bp.CardName}</span>
          </div>
        )}
      />

      {/* Project / WO Lookup Dialog */}
      <LookupDialog
        isOpen={isProjectLookupOpen}
        onClose={() => setIsProjectLookupOpen(false)}
        title="Pesquisar Projeto / WO (Dimensão 4)"
        placeholder="Digite o código ou nome do projeto..."
        onSelect={(p: any) => {
          const projCode = p.Code || p.ProjectCode || p.CenterCode || '';
          setSelectedQuote((prev: any) => {
            if (!prev) return prev;
            const updatedLines = (prev.DocumentLines || []).map((l: any) => ({
              ...l,
              CostingCode4: projCode,
              ProjectCode: projCode
            }));
            return {
              ...prev,
              U_Projeto: projCode,
              Project: projCode,
              ProjectCode: projCode,
              CostingCode4: projCode,
              DocumentLines: updatedLines
            };
          });
          toast.success(`Projeto "${projCode}" aplicado com sucesso ao cabeçalho e às linhas!`);
          setIsProjectLookupOpen(false);
        }}
        searchFn={async (query: string) => {
          try {
            const all = projects.length > 0 ? projects : await sapService.getProjects();
            if (!query.trim()) return all;
            const term = normalizeSearchText(query);
            return all.filter((p: any) =>
              normalizeSearchText(p.Code).includes(term) ||
              normalizeSearchText(p.Name).includes(term)
            );
          } catch {
            return projects;
          }
        }}
        renderItem={(p: any) => (
          <div className="flex justify-between items-center w-full">
            <span className="font-black text-xs text-evo-dark group-hover:text-evo-teal">{p.Code}</span>
            <span className="text-[11px] font-bold text-evo-dark/60 uppercase truncate max-w-[280px]">{p.Name}</span>
          </div>
        )}
      />

      {/* Personnel Cost Sub-Modal */}
      <PersonnelCostModal
        isOpen={isPersCostModalOpen}
        onClose={() => setIsPersCostModalOpen(false)}
        docEntry={selectedQuote?.DocEntry}
        lineIndex={activeLineIndex}
        existingCode={activeLineIndex !== null && selectedQuote?.DocumentLines?.[activeLineIndex] ? (selectedQuote.DocumentLines[activeLineIndex].U_nItem || selectedQuote.DocumentLines[activeLineIndex].U_nITEM) : null}
        onSaved={(code, calculatedTotal, measurementData) => {
          if (activeLineIndex !== null) {
            handleSavePersonnelMeasurement(activeLineIndex, code, calculatedTotal, measurementData);
          }
          setIsPersCostModalOpen(false);
        }}
      />

      {/* Rental Cost Sub-Modal */}
      <RentalCostModal
        isOpen={isRentalCostModalOpen}
        onClose={() => setIsRentalCostModalOpen(false)}
        docEntry={selectedQuote?.DocEntry}
        lineIndex={activeLineIndex}
        existingCode={activeLineIndex !== null && selectedQuote?.DocumentLines?.[activeLineIndex] ? (selectedQuote.DocumentLines[activeLineIndex].U_ItemLoc || selectedQuote.DocumentLines[activeLineIndex].U_ITEMLOC) : null}
        itemDescription={activeLineIndex !== null && selectedQuote?.DocumentLines?.[activeLineIndex] ? (selectedQuote.DocumentLines[activeLineIndex].ItemDescription || selectedQuote.DocumentLines[activeLineIndex].ItemName || selectedQuote.DocumentLines[activeLineIndex].Dscription || '') : ''}
        itemCode={activeLineIndex !== null && selectedQuote?.DocumentLines?.[activeLineIndex] ? selectedQuote.DocumentLines[activeLineIndex].ItemCode : ''}
        initialUnitPrice={activeLineIndex !== null && selectedQuote?.DocumentLines?.[activeLineIndex] ? Number(selectedQuote.DocumentLines[activeLineIndex].Price || selectedQuote.DocumentLines[activeLineIndex].UnitPrice || 0) : 0}
        lineQuantity={activeLineIndex !== null && selectedQuote?.DocumentLines?.[activeLineIndex] ? Number(selectedQuote.DocumentLines[activeLineIndex].Quantity || 1) : 1}
        onSaved={(code, calculatedTotal, measurementData) => {
          if (activeLineIndex !== null) {
            handleSaveRentalMeasurement(activeLineIndex, code, calculatedTotal, measurementData);
          }
          setIsRentalCostModalOpen(false);
        }}
      />

      {/* Draft Invoice Confirmation Prompt */}
      <DraftInvoicePromptModal
        isOpen={isDraftInvoicePromptOpen}
        order={createdOrderData}
        onConfirm={() => {
          setIsDraftInvoicePromptOpen(false);
          setOrderForPrint(createdOrderData);
          setIsPrintModalOpen(true);
        }}
        onCancel={() => {
          setIsDraftInvoicePromptOpen(false);
        }}
      />

      {/* Sales Order Print Layout Modal */}
      <SalesOrderPrintModal
        isOpen={isPrintModalOpen}
        onClose={() => setIsPrintModalOpen(false)}
        order={orderForPrint}
        userEmail={userEmail}
        onEdit={(order) => {
          setIsPrintModalOpen(false);
          const entry = order?.DocEntry || orderForPrint?.DocEntry;
          if (entry && onNavigateToSalesOrder) {
            onNavigateToSalesOrder(Number(entry));
          }
        }}
      />
    </motion.div>
  );
}

function SalesOrdersView({
  userEmail = "",
  initialDocEntry,
  onClearSelection
}: {
  userEmail?: string;
  initialDocEntry?: number | null;
  onClearSelection?: () => void;
  key?: string;
}) {
  const [orders, setOrders] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedOrder, setSelectedOrder] = useState<any>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [showConfirmClose, setShowConfirmClose] = useState(false);
  const isSavingOrderRef = useRef(false);
  const [filters, setFilters] = useState<DocumentFilters>({
    docNum: '',
    wo: '',
    po: '',
    clientCode: '',
    clientName: '',
    clientCnpj: ''
  });
  const [appliedFilters, setAppliedFilters] = useState<DocumentFilters>({
    docNum: '',
    wo: '',
    po: '',
    clientCode: '',
    clientName: '',
    clientCnpj: ''
  });
  const [statusFilter, setStatusFilter] = useState<'all' | 'open' | 'closed'>('all');
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(20);
  const [hasMore, setHasMore] = useState(true);

  const [costCenters, setCostCenters] = useState<any[]>([]);
  const [projects, setProjects] = useState<any[]>([]);

  // Sub-modals & Lookups
  const [isPersCostModalOpen, setIsPersCostModalOpen] = useState(false);
  const [isRentalCostModalOpen, setIsRentalCostModalOpen] = useState(false);
  const [activeLineIndex, setActiveLineIndex] = useState<number | null>(null);
  const [isItemLookupOpen, setIsItemLookupOpen] = useState(false);
  const [isBPLookupOpen, setIsBPLookupOpen] = useState(false);
  const [lineIndexForLookup, setLineIndexForLookup] = useState<number | null>(null);
  const [isProjectLookupOpen, setIsProjectLookupOpen] = useState(false);

  // Print Layout Modal
  const [isPrintModalOpen, setIsPrintModalOpen] = useState(false);
  const [orderForPrint, setOrderForPrint] = useState<any>(null);

  const handleOpenPrintLayout = (orderToPrint: any) => {
    setOrderForPrint(orderToPrint);
    setIsPrintModalOpen(true);
  };

  const isOrderServiceMainUsage = (o: any) => {
    if (!o) return false;
    const usage = o.TaxExtension?.MainUsage ?? o.MainUsage ?? o.mainusage ?? (o.DocumentLines && o.DocumentLines.length > 0 ? o.DocumentLines[0]?.Usage : undefined);
    return Number(usage) === 9;
  };

  const fetchOrders = async (targetPage = page, targetFilters = appliedFilters, targetPageSize = pageSize) => {
    setIsLoading(true);
    try {
      let clientTarget = targetFilters.clientCode;
      if (!clientTarget && targetFilters.clientName) {
        const match = sapService.findCustomerMatch(targetFilters.clientName);
        clientTarget = match ? match.CardCode : targetFilters.clientName;
      }
      const searchTarget = targetFilters.docNum || clientTarget || targetFilters.wo || targetFilters.po || '';
      const data = await sapService.getOrders({
        skip: targetPage * targetPageSize,
        top: targetFilters.wo ? Math.max(targetPageSize, 100) : targetPageSize,
        search: searchTarget,
        wo: targetFilters.wo?.trim() || undefined
      });
      const rawList = Array.isArray(data) ? data : [];
      const orderList = rawList.filter(isOrderServiceMainUsage);
      setOrders(orderList);
      setHasMore(rawList.length >= targetPageSize);
    } catch (error) {
      toast.error('Erro ao buscar pedidos de venda.');
    } finally {
      setIsLoading(false);
    }
  };

  const loadAuxData = async () => {
    try {
      const [ccData, projData] = await Promise.all([
        sapService.getDistributionRules(),
        sapService.getProjects()
      ]);
      setCostCenters(ccData || []);
      setProjects(projData || []);
    } catch (e) {
      console.warn('Erro ao carregar centros de custo ou projetos:', e);
    }
  };

  useEffect(() => {
    setPage(0);
    fetchOrders(0, appliedFilters, pageSize);
    loadAuxData();
  }, []);

  const handleApplySearch = (targetFilters = filters) => {
    setPage(0);
    setAppliedFilters(targetFilters);
    fetchOrders(0, targetFilters, pageSize);
  };

  const handleClearSearch = () => {
    const emptyFilters: DocumentFilters = {
      docNum: '',
      wo: '',
      po: '',
      clientCode: '',
      clientName: '',
      clientCnpj: ''
    };
    setFilters(emptyFilters);
    setAppliedFilters(emptyFilters);
    setPage(0);
    fetchOrders(0, emptyFilters, pageSize);
  };

  const handlePageChange = (newPage: number) => {
    if (newPage < 0) return;
    setPage(newPage);
    fetchOrders(newPage, appliedFilters, pageSize);
  };

  const handlePageSizeChange = (newSize: number) => {
    setPageSize(newSize);
    setPage(0);
    fetchOrders(0, appliedFilters, newSize);
  };

  const filteredOrders = orders.filter(o => {
    // Apenas pedidos com campo mainusage = 9 (serviço prestado)
    if (!isOrderServiceMainUsage(o)) return false;

    const isOpen = o.DocumentStatus === 'bost_Open' || o.DocumentStatus === 'O';
    const matchesStatus = statusFilter === 'all' ||
      (statusFilter === 'open' && isOpen) ||
      (statusFilter === 'closed' && !isOpen);
    if (!matchesStatus) return false;

    if (appliedFilters.docNum.trim()) {
      const term = appliedFilters.docNum.trim().toLowerCase();
      const docNum = String(o.DocNum || '').toLowerCase();
      const docEntry = String(o.DocEntry || '').toLowerCase();
      if (!docNum.includes(term) && !docEntry.includes(term)) return false;
    }

    if (appliedFilters.wo.trim()) {
      const term = appliedFilters.wo.trim().toLowerCase();
      const wo = getDocumentWO(o).toLowerCase();
      if (!wo.includes(term)) return false;
    }

    if (appliedFilters.po.trim()) {
      const term = appliedFilters.po.trim().toLowerCase();
      const poCliente = String(o.NumAtCard || o.U_POCliente || '').toLowerCase();
      if (!poCliente.includes(term)) return false;
    }

    if (appliedFilters.clientCode.trim() || appliedFilters.clientName.trim()) {
      const codeTerm = appliedFilters.clientCode.trim().toLowerCase();
      const nameTerm = appliedFilters.clientName.trim();
      const cardCode = String(o.CardCode || '').toLowerCase();
      const cardName = String(o.CardName || '').toLowerCase();
      const matchesCode = codeTerm ? cardCode.includes(codeTerm) : false;
      const matchesName = nameTerm ? (cardName.includes(nameTerm.toLowerCase()) || matchPartnerQuery(o, nameTerm)) : false;
      if (!matchesCode && !matchesName) return false;
    }

    return true;
  });

  const appliedFiltersSummary = useMemo(() => {
    const parts: string[] = [];
    if (appliedFilters.docNum) parts.push(`Nº: ${appliedFilters.docNum}`);
    if (appliedFilters.wo) parts.push(`WO: ${appliedFilters.wo}`);
    if (appliedFilters.po) parts.push(`PO: ${appliedFilters.po}`);
    if (appliedFilters.clientCode || appliedFilters.clientName) {
      parts.push(`Cliente: ${appliedFilters.clientCode ? `[${appliedFilters.clientCode}] ` : ''}${appliedFilters.clientName || ''}`);
    }
    return parts.length > 0 ? parts.join(' | ') : null;
  }, [appliedFilters]);

  const handleCreateNew = () => {
    setSelectedOrder({
      CardCode: '',
      CardName: '',
      DocDueDate: new Date().toISOString().split('T')[0],
      U_Projeto: '',
      CostingCode4: '',
      NumAtCard: '',
      Comments: '',
      DiscountPercent: 0,
      TotalDiscount: 0,
      BPL_IDAssignedToInvoice: 1,
      MainUsage: 9,
      TaxExtension: {
        MainUsage: 9
      },
      DocumentLines: [
        { ItemCode: '', ItemDescription: '', Quantity: 1, Price: 0, DiscountPercent: 0, Usage: 9, CostingCode: 'BR', CostingCode2: 'MATRIZ', CostingCode3: 'OPER_OFF', CostingCode4: 'BASE', ProjectCode: '', U_nITEM: '', U_ItemLoc: '' }
      ]
    });
    setIsModalOpen(true);
  };

  const handleEdit = async (order: any) => {
    try {
      const fullOrder = await sapService.getOrder(order.DocEntry);
      if (fullOrder && fullOrder.DocumentLines) {
        fullOrder.DocumentLines = fullOrder.DocumentLines.map((l: any) => {
          const commVal = l.CommisionPercent ?? l.CommissionPercent ?? l.Commission;
          const taxaVal = (commVal !== undefined && commVal !== null && Number(commVal) > 0)
            ? String(commVal).replace('.', ',')
            : (l.Taxa ? String(l.Taxa).replace('.', ',') : '');
          const hasTaxa = (Number(commVal) > 0) || (taxaVal !== '' && parseDecimalInput(taxaVal) > 0);
          const nItem = hasTaxa ? '' : (l.U_nItem ?? l.U_nITEM ?? '');
          const itemLoc = hasTaxa ? '' : (l.U_ItemLoc ?? l.U_ITEMLOC ?? '');

          return {
            ...l,
            Taxa: taxaVal,
            CommisionPercent: commVal !== undefined && commVal !== null ? Number(commVal) : (taxaVal ? parseDecimalInput(taxaVal) : undefined),
            CommissionPercent: commVal !== undefined && commVal !== null ? Number(commVal) : (taxaVal ? parseDecimalInput(taxaVal) : undefined),
            Commission: commVal !== undefined && commVal !== null ? Number(commVal) : (taxaVal ? parseDecimalInput(taxaVal) : undefined),
            ItemDescription: l.ItemDescription || l.ItemName || l.Dscription || '',
            DiscountPercent: Number(l.DiscountPercent) || 0,
            CostingCode: l.CostingCode || 'BR',
            CostingCode2: l.CostingCode2 || 'MATRIZ',
            CostingCode3: l.CostingCode3 || 'OPER_OFF',
            CostingCode4: l.CostingCode4 || fullOrder.CostingCode4 || fullOrder.U_Projeto || fullOrder.Project || fullOrder.ProjectCode || 'BASE',
            U_nItem: nItem,
            U_nITEM: nItem,
            U_ItemLoc: itemLoc,
            U_ITEMLOC: itemLoc,
            Price: l.Price ?? l.UnitPrice ?? 0
          };
        });
      }
      if (fullOrder) {
        fullOrder.DiscountPercent = Number(fullOrder.DiscountPercent) || 0;
        fullOrder.TotalDiscount = Number(fullOrder.TotalDiscount) || 0;
      }
      setSelectedOrder(fullOrder);
      setIsModalOpen(true);
    } catch (error) {
      toast.error('Erro ao carregar detalhes do pedido de venda.');
    }
  };

  // Effect to auto-open if initialDocEntry is passed
  useEffect(() => {
    if (initialDocEntry) {
      const openTarget = async () => {
        try {
          const order = await sapService.getOrder(initialDocEntry);
          if (order) {
            handleEdit(order);
          }
        } catch {
          const matched = orders.find(o => o.DocEntry === initialDocEntry || o.DocNum === initialDocEntry);
          if (matched) {
            handleEdit(matched);
          }
        } finally {
          if (onClearSelection) onClearSelection();
        }
      };
      openTarget();
    }
  }, [initialDocEntry]);

  const handleSaveOrder = async () => {
    if (!selectedOrder) return;
    if (!selectedOrder.CardCode) {
      toast.error('Selecione o código do cliente.');
      return;
    }
    setIsSaving(true);
    isSavingOrderRef.current = true;
    try {
      const proj = selectedOrder.CostingCode4 || selectedOrder.U_Projeto || selectedOrder.Project || selectedOrder.ProjectCode || 'BASE';
      const financialProj = resolveSapFinancialProject(proj);
      const preparedLines = (selectedOrder.DocumentLines || []).map((line: any) => {
        const taxaNum = line.Taxa !== undefined && line.Taxa !== null && String(line.Taxa).trim() !== ''
          ? parseDecimalInput(line.Taxa)
          : (Number(line.CommisionPercent ?? line.CommissionPercent ?? line.Commission) || 0);
        const hasTaxa = taxaNum > 0;

        return {
          ...line,
          Taxa: line.Taxa,
          CommisionPercent: hasTaxa ? taxaNum : 0,
          CommissionPercent: hasTaxa ? taxaNum : 0,
          Commission: hasTaxa ? taxaNum : 0,
          U_nItem: hasTaxa ? null : (line.U_nItem ?? null),
          U_nITEM: hasTaxa ? null : (line.U_nITEM ?? null),
          U_ItemLoc: hasTaxa ? null : (line.U_ItemLoc ?? null),
          U_ITEMLOC: hasTaxa ? null : (line.U_ITEMLOC ?? null),
          DiscountPercent: Number(line.DiscountPercent) || 0,
          CostingCode: line.CostingCode || 'BR',
          CostingCode2: line.CostingCode2 || 'MATRIZ',
          CostingCode3: line.CostingCode3 || 'OPER_OFF',
          CostingCode4: line.CostingCode4 || proj,
          ProjectCode: resolveSapFinancialProject(line.ProjectCode) || undefined
        };
      });

      const orderToSave = {
        ...selectedOrder,
        DiscountPercent: selectedOrder.DiscountPercent !== undefined ? Number(selectedOrder.DiscountPercent) : 0,
        TotalDiscount: selectedOrder.TotalDiscount !== undefined ? Number(selectedOrder.TotalDiscount) : 0,
        U_Projeto: proj !== 'BASE' ? proj : undefined,
        Project: financialProj || undefined,
        ProjectCode: financialProj || undefined,
        CostingCode4: proj,
        MainUsage: 9,
        TaxExtension: {
          ...(selectedOrder.TaxExtension || {}),
          MainUsage: 9
        },
        DocumentLines: preparedLines.map((l: any) => ({ ...l, Usage: l.Usage ? Number(l.Usage) : 9 }))
      };

      if (selectedOrder.DocEntry) {
        await sapService.updateOrder(selectedOrder.DocEntry, orderToSave);
        toast.success('Pedido de Venda atualizado!');
      } else {
        await sapService.createOrder(orderToSave);
        toast.success('Pedido de Venda criado com sucesso no SAP!');
      }
      fetchOrders();
      setIsModalOpen(false);
    } catch (error: any) {
      const errDetail = error?.response?.data?.error?.message?.value || error?.message || '';
      toast.error(`Erro ao salvar pedido de venda: ${errDetail}`);
    } finally {
      setIsSaving(false);
      isSavingOrderRef.current = false;
    }
  };

  const handleDeleteOrder = async () => {
    if (!selectedOrder?.DocEntry) return;
    setIsSaving(true);
    isSavingOrderRef.current = true;
    try {
      await sapService.deleteOrder(selectedOrder.DocEntry);
      toast.success('Pedido de Venda excluído/cancelado.');
      fetchOrders();
      setIsModalOpen(false);
    } catch (error) {
      toast.error('Erro ao excluir pedido.');
    } finally {
      setIsSaving(false);
      isSavingOrderRef.current = false;
    }
  };

  const handleSavePersonnelMeasurement = (lineIdx: number, code: string, personnelTotal: number, measurementData?: any) => {
    setSelectedOrder((prev: any) => {
      if (!prev) return prev;
      const lines = [...(prev.DocumentLines || [])];
      const line = lines[lineIdx];
      if (!line) return prev;
      const currentRentalCost = Number(line.lineRentalCost ?? 0);
      const newPersonnelCost = Number(personnelTotal) || 0;
      const combinedTotal = newPersonnelCost + currentRentalCost;
      const qty = Math.max(1, Number(line.Quantity) || 1);
      const newUnitPrice = combinedTotal > 0 ? (combinedTotal / qty) : (Number(line.Price) || 0);

      lines[lineIdx] = {
        ...line,
        Taxa: '',
        Commission: 0,
        CommissionPercent: 0,
        U_nItem: code,
        U_nITEM: code,
        U_Colaborador: measurementData?.U_Colaborador || line.U_Colaborador || '',
        linePersonnelCost: newPersonnelCost,
        Price: combinedTotal > 0 ? newUnitPrice : line.Price,
        UnitPrice: combinedTotal > 0 ? newUnitPrice : (line.UnitPrice ?? line.Price),
        _persCost: measurementData,
        _personnelCost: measurementData
      };
      return { ...prev, DocumentLines: lines };
    });
    toast.success(`Receita Pessoa (R$ ${personnelTotal.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}) vinculada! Linha atualizada.`);
  };

  const handleSaveRentalMeasurement = (lineIdx: number, code: string, rentalTotal: number, measurementData?: any) => {
    setSelectedOrder((prev: any) => {
      if (!prev) return prev;
      const lines = [...(prev.DocumentLines || [])];
      const line = lines[lineIdx];
      if (!line) return prev;
      const currentPersonnelCost = Number(line.linePersonnelCost ?? 0);
      const newRentalCost = Number(rentalTotal) || 0;
      const combinedTotal = currentPersonnelCost + newRentalCost;
      const qty = Math.max(1, Number(line.Quantity) || 1);
      const newUnitPrice = combinedTotal > 0 ? (combinedTotal / qty) : (Number(line.Price) || 0);

      lines[lineIdx] = {
        ...line,
        Taxa: '',
        Commission: 0,
        CommissionPercent: 0,
        U_ItemLoc: code,
        U_ITEMLOC: code,
        lineRentalCost: newRentalCost,
        _rentCost: measurementData,
        Price: combinedTotal > 0 ? newUnitPrice : line.Price,
        UnitPrice: combinedTotal > 0 ? newUnitPrice : (line.UnitPrice ?? line.Price)
      };
      return { ...prev, DocumentLines: lines };
    });
    toast.success(`Receita Locação (R$ ${rentalTotal.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}) vinculada! Linha atualizada.`);
  };

  const handleAddLine = () => {
    const proj = selectedOrder.CostingCode4 || selectedOrder.U_Projeto || selectedOrder.Project || selectedOrder.ProjectCode || 'BASE';
    const currentLines = selectedOrder?.DocumentLines || [];
    const newIdx = currentLines.length;
    const newLine = {
      ItemCode: '',
      ItemDescription: '',
      Quantity: 1,
      Taxa: '',
      Price: 0,
      UnitPrice: 0,
      CostingCode: 'BR',
      CostingCode2: 'MATRIZ',
      CostingCode3: 'OPER_OFF',
      CostingCode4: proj,
      ProjectCode: resolveSapFinancialProject(proj) || '',
      U_nITEM: '',
      U_ItemLoc: '',
      U_nItem: '',
      DiscountPercent: 0
    };
    setSelectedOrder((prev: any) => ({
      ...prev,
      DocumentLines: [...(prev?.DocumentLines || []), newLine]
    }));
    setLineIndexForLookup(newIdx);
    setIsItemLookupOpen(true);
  };

  const handleRemoveLine = (index: number) => {
    setSelectedOrder((prev: any) => {
      if (!prev) return prev;
      const updated = (prev.DocumentLines || []).filter((_: any, i: number) => i !== index);
      return { ...prev, DocumentLines: updated };
    });
  };

  const updateLine = (index: number, field: string, value: any) => {
    setSelectedOrder((prev: any) => {
      if (!prev) return prev;
      const newLines = [...(prev.DocumentLines || [])];
      if (newLines[index]) {
        const isTaxaField = field === 'Taxa';
        const taxaVal = isTaxaField ? parseDecimalInput(value) : 0;
        newLines[index] = {
          ...newLines[index],
          [field]: value,
          ...(field === 'CostingCode4' ? { ProjectCode: value } : {}),
          ...(isTaxaField && taxaVal > 0 ? {
            CommisionPercent: taxaVal,
            CommissionPercent: taxaVal,
            Commission: taxaVal,
            U_nItem: '',
            U_nITEM: '',
            U_ItemLoc: '',
            U_ITEMLOC: '',
            linePersonnelCost: 0,
            lineRentalCost: 0
          } : {})
        };
      }
      return { ...prev, DocumentLines: newLines };
    });
  };

  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-8 p-6">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-white p-8 border border-evo-bg shadow-sm">
        <div>
          <div className="flex items-center gap-3">
            <ShoppingCart className="w-8 h-8 text-evo-teal" />
            <h1 className="text-3xl font-black tracking-tighter uppercase text-evo-dark">Pedidos de Venda (Draft Invoice)</h1>
            <span className="px-2.5 py-1 bg-emerald-500/10 border border-emerald-500/20 text-emerald-700 text-[10px] font-black uppercase tracking-wider">
              Serviço Prestado (ID 9)
            </span>
          </div>
          <p className="text-[10px] font-bold text-evo-dark/40 uppercase tracking-[0.3em] mt-1">Gestão de Vendas (Serviço Prestado • Utilização 9), WO, PO Cliente e Documentos Comprobatórios</p>
        </div>
        <Button onClick={handleCreateNew} className="evo-button-primary rounded-none px-8 h-12 text-xs uppercase tracking-widest font-black shadow-xl">
          <Plus className="w-4 h-4 mr-2" /> Novo Pedido de Venda
        </Button>
      </div>

      <DocumentListFilterBar
        docNumberLabel="Nº Pedido"
        docNumberPlaceholder="Ex: 1029..."
        clientLabel="Cliente"
        partnerType="customer"
        filters={filters}
        onChangeFilters={setFilters}
        onSearch={handleApplySearch}
        onClear={handleClearSearch}
        onRefresh={() => fetchOrders(page, appliedFilters, pageSize)}
        isLoading={isLoading}
        statusFilter={statusFilter}
        onChangeStatusFilter={setStatusFilter}
        appliedFiltersSummary={appliedFiltersSummary}
        totalResults={filteredOrders.length}
      />

      <div className="grid grid-cols-1 gap-6">
        <Card className="evo-card border-none overflow-hidden shadow-lg">
          <Table>
            <TableHeader className="bg-evo-dark">
              <TableRow className="border-none hover:bg-transparent">
                <TableHead className="text-[9px] font-black uppercase tracking-widest text-white/50 px-6 py-4">Nº Pedido</TableHead>
                <TableHead className="text-[9px] font-black uppercase tracking-widest text-white/50 px-6 py-4">WO (Projeto)</TableHead>
                <TableHead className="text-[9px] font-black uppercase tracking-widest text-white/50 px-6 py-4">PO Cliente</TableHead>
                <TableHead className="text-[9px] font-black uppercase tracking-widest text-white/50 px-6 py-4">Cód. Cliente</TableHead>
                <TableHead className="text-[9px] font-black uppercase tracking-widest text-white/50 px-6 py-4">Nome do Cliente</TableHead>
                <TableHead className="text-[9px] font-black uppercase tracking-widest text-white/50 px-6 py-4">Data Vencimento</TableHead>
                <TableHead className="text-[9px] font-black uppercase tracking-widest text-white/50 px-6 py-4">Total Pedido</TableHead>
                <TableHead className="text-[9px] font-black uppercase tracking-widest text-white/50 px-6 py-4">Status</TableHead>
                <TableHead className="text-[9px] font-black uppercase tracking-widest text-white/50 px-6 py-4 text-right">Ações</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow><TableCell colSpan={9} className="text-center py-20 opacity-30 animate-pulse uppercase text-[10px] font-black tracking-widest">Sincronizando pedidos de venda (Serviço Prestado - ID 9)...</TableCell></TableRow>
              ) : filteredOrders.length === 0 ? (
                <TableRow><TableCell colSpan={9} className="text-center py-20 text-[10px] font-black uppercase tracking-widest opacity-20">Nenhum pedido de venda (Serviço Prestado - ID 9) encontrado</TableCell></TableRow>
              ) : filteredOrders.map((o) => {
                const wo = getDocumentWO(o);
                const poCliente = o.NumAtCard || o.U_POCliente || '-';
                return (
                  <TableRow key={o.DocEntry} className="border-evo-bg hover:bg-evo-teal/5 transition-colors group">
                    <TableCell className="px-6 py-5 font-black text-xs text-evo-dark">{o.DocNum || o.DocEntry}</TableCell>
                    <TableCell className="px-6 py-5">
                      <span className="inline-flex items-center gap-1 font-black text-[10px] text-evo-teal bg-evo-teal/10 px-2 py-0.5 border border-evo-teal/20 uppercase tracking-tight">
                        {wo}
                      </span>
                    </TableCell>
                    <TableCell className="px-6 py-5 font-black text-[10px] text-evo-dark uppercase">
                      {poCliente !== '-' ? (
                        <span className="inline-flex items-center gap-1 bg-blue-50 text-blue-700 px-2 py-0.5 border border-blue-200">
                          {poCliente}
                        </span>
                      ) : (
                        <span className="text-evo-dark/30">-</span>
                      )}
                    </TableCell>
                    <TableCell className="px-6 py-5 font-bold text-[10px] uppercase">{o.CardCode}</TableCell>
                    <TableCell className="px-6 py-5 font-bold text-[10px] uppercase truncate max-w-[200px]">{o.CardName || "N/A"}</TableCell>
                    <TableCell className="px-6 py-5 text-[10px] font-bold">{o.DocDueDate ? new Date(o.DocDueDate).toLocaleDateString('pt-BR') : '-'}</TableCell>
                    <TableCell className="px-6 py-5 font-black text-xs text-evo-teal">R$ {Number(o.DocTotal || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</TableCell>
                    <TableCell className="px-6 py-5">
                      <Badge className={`rounded-none text-[8px] font-black uppercase tracking-widest ${o.DocumentStatus === 'bost_Open' || o.DocumentStatus === 'O' ? 'bg-evo-teal/10 text-evo-teal border-evo-teal' : 'bg-gray-100 text-gray-500'}`}>
                        {o.DocumentStatus === 'bost_Open' || o.DocumentStatus === 'O' ? 'Aberta' : 'Fechada'}
                      </Badge>
                    </TableCell>
                    <TableCell className="px-6 py-5 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          onClick={() => handleOpenPrintLayout(o)}
                          className="p-3 hover:bg-evo-teal hover:text-white text-evo-teal transition-all rounded-none border border-evo-bg"
                          title="Visualizar Layout de Impressão PDF"
                        >
                          <Printer className="w-4 h-4" />
                        </button>
                        <button onClick={() => handleEdit(o)} className="p-3 hover:bg-evo-dark hover:text-white transition-all rounded-none border border-evo-bg" title="Editar/Visualizar">
                          <Edit className="w-4 h-4" />
                        </button>
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>

          {/* Pagination bar */}
          <div className="p-4 bg-white border-t border-evo-bg flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-4 text-xs font-bold text-evo-dark/60">
              <span>Página {page + 1} ({orders.length} pedidos nesta página)</span>
              <div className="flex items-center gap-2">
                <span className="text-[10px] uppercase font-black tracking-widest text-evo-dark/40">Exibir:</span>
                <select
                  value={pageSize}
                  onChange={(e) => handlePageSizeChange(Number(e.target.value))}
                  className="border border-evo-bg bg-white px-2 py-1 text-xs font-bold rounded-none focus:outline-none"
                >
                  <option value={20}>20 por página</option>
                  <option value={50}>50 por página</option>
                  <option value={100}>100 por página</option>
                </select>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => handlePageChange(0)}
                disabled={page === 0 || isLoading}
                className="rounded-none h-9 px-3 text-[10px] uppercase font-black tracking-widest"
                title="Primeira Página"
              >
                <ChevronsLeft className="w-3.5 h-3.5" />
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => handlePageChange(page - 1)}
                disabled={page === 0 || isLoading}
                className="rounded-none h-9 px-4 text-[10px] uppercase font-black tracking-widest flex items-center gap-1"
              >
                <ChevronLeft className="w-3.5 h-3.5" /> Anterior
              </Button>
              <span className="px-3 py-1 bg-evo-dark text-white text-xs font-black min-w-[32px] text-center">
                {page + 1}
              </span>
              <Button
                variant="outline"
                size="sm"
                onClick={() => handlePageChange(page + 1)}
                disabled={!hasMore || orders.length < pageSize || isLoading}
                className="rounded-none h-9 px-4 text-[10px] uppercase font-black tracking-widest flex items-center gap-1"
              >
                Próxima <ChevronRight className="w-3.5 h-3.5" />
              </Button>
              <div className="flex items-center gap-1.5 ml-2 border-l border-evo-bg pl-3">
                <span className="text-[10px] uppercase font-bold text-evo-dark/40">Ir pág:</span>
                <input
                  type="number"
                  min={1}
                  placeholder={`${page + 1}`}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      const val = parseInt((e.target as HTMLInputElement).value, 10);
                      if (!isNaN(val) && val >= 1) {
                        handlePageChange(val - 1);
                        (e.target as HTMLInputElement).value = '';
                      }
                    }
                  }}
                  className="w-14 h-9 border border-evo-bg text-center text-xs font-bold rounded-none focus:outline-none"
                  title="Digite o número da página e pressione Enter"
                />
              </div>
            </div>
          </div>
        </Card>
      </div>

      {/* Main Order Modal */}
      <Dialog
        open={isModalOpen}
        onOpenChange={(open) => {
          if (!open) {
            if (isSavingOrderRef.current) {
              setIsModalOpen(false);
            } else {
              setShowConfirmClose(true);
            }
          } else {
            setIsModalOpen(true);
          }
        }}
      >
        <DialogContent className="w-[98vw] max-w-[98vw] sm:max-w-[98vw] 2xl:max-w-[98vw] h-[95vh] flex flex-col p-0 rounded-none overflow-hidden border-none shadow-2xl">
          <DialogHeader className="bg-evo-dark p-6 sm:p-8 text-white relative shrink-0">
            <div className="absolute top-0 right-0 p-6 flex items-center gap-3 z-10">
              {selectedOrder?.DocEntry && (
                <Button
                  type="button"
                  onClick={() => handleOpenPrintLayout(selectedOrder)}
                  className="rounded-none uppercase text-[9px] font-black px-4 h-10 tracking-widest bg-evo-teal hover:bg-evo-teal-dark text-white flex items-center gap-1.5 shadow-md"
                  title="Visualizar layout de impressão e baixar PDF"
                >
                  <Printer className="w-3.5 h-3.5" />
                  Layout Impressão (PDF)
                </Button>
              )}
              {selectedOrder?.DocEntry && (
                <Button
                  onClick={handleDeleteOrder}
                  disabled={isSaving}
                  variant="destructive"
                  className="rounded-none uppercase text-[9px] font-black px-6 h-10 tracking-widest"
                >
                  Excluir Pedido
                </Button>
              )}
              <Button
                type="button"
                variant="ghost"
                onClick={() => setShowConfirmClose(true)}
                className="text-white hover:bg-white/10 p-2 h-10 w-10 flex items-center justify-center rounded-none"
              >
                <X className="w-6 h-6" />
              </Button>
            </div>
            <DialogTitle className="text-3xl font-black tracking-tighter uppercase pr-48 flex items-center gap-3">
              <span>{selectedOrder?.DocEntry ? `Pedido de Venda #${selectedOrder.DocNum || selectedOrder.DocEntry}` : 'Novo Pedido de Venda'}</span>
              <span className="text-[10px] bg-emerald-500/20 text-emerald-300 border border-emerald-400/30 px-2 py-0.5 tracking-wider font-mono">
                Utilização 9 - Serviço Prestado
              </span>
            </DialogTitle>
            <p className="text-[10px] font-bold text-white/40 uppercase tracking-[0.4em] mt-1">Preenchimento de Venda, WO, PO Cliente, Centros de Custo e Anexos de Comprovação</p>
          </DialogHeader>

          <div className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8 bg-evo-bg/30">
            {selectedOrder && (
              <div className="space-y-8">
                <div className="grid grid-cols-1 md:grid-cols-5 gap-6 bg-white p-8 border border-evo-bg shadow-sm">
                  <div className="space-y-2">
                    <label className="text-[10px] font-black uppercase tracking-widest text-evo-dark/40">Código do Cliente</label>
                    <div className="flex gap-1">
                      <Input
                        value={selectedOrder.CardCode}
                        onChange={(e) => setSelectedOrder({ ...selectedOrder, CardCode: e.target.value })}
                        className="rounded-none border-2 border-evo-dark/10 focus:border-evo-teal h-11 uppercase font-bold flex-1"
                        placeholder="EX: C20000"
                      />
                      <Button
                        type="button"
                        variant="outline"
                        className="rounded-none h-11 w-11 p-0 border-2 border-evo-dark/10"
                        onClick={() => setIsBPLookupOpen(true)}
                      >
                        <Search className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                  <div className="space-y-2 md:col-span-2">
                    <label className="text-[10px] font-black uppercase tracking-widest text-evo-dark/40">Nome do Cliente</label>
                    <Input
                      value={selectedOrder.CardName || ""}
                      onChange={(e) => setSelectedOrder({ ...selectedOrder, CardName: e.target.value })}
                      placeholder="Nome do Cliente"
                      className="rounded-none border-2 border-evo-dark/10 h-11 font-bold"
                    />
                  </div>
                  <div className="space-y-2">
                    <div className="flex justify-between items-center">
                      <label className="text-[10px] font-black uppercase tracking-widest text-evo-dark/40">WO (Projeto)</label>
                      <span className="text-[8px] font-bold text-evo-teal uppercase">Dimensão 4</span>
                    </div>
                    <div className="flex gap-1">
                      <Input
                        value={selectedOrder.CostingCode4 || selectedOrder.U_Projeto || selectedOrder.Project || selectedOrder.ProjectCode || ""}
                        onChange={(e) => {
                          const val = e.target.value.toUpperCase();
                          setSelectedOrder((prev: any) => {
                            if (!prev) return prev;
                            const updatedLines = (prev.DocumentLines || []).map((l: any) => ({
                              ...l,
                              CostingCode4: val,
                              ProjectCode: val
                            }));
                            return {
                              ...prev,
                              U_Projeto: val,
                              Project: val,
                              ProjectCode: val,
                              CostingCode4: val,
                              DocumentLines: updatedLines
                            };
                          });
                        }}
                        placeholder="EX: WO 2040 OU PROJETO"
                        className="rounded-none border-2 border-evo-dark/10 focus:border-evo-teal h-11 uppercase font-bold text-evo-teal flex-1"
                      />
                      <Button
                        type="button"
                        variant="outline"
                        className="rounded-none h-11 w-11 p-0 border-2 border-evo-dark/10 shrink-0 hover:bg-evo-dark hover:text-white"
                        onClick={() => setIsProjectLookupOpen(true)}
                        title="Pesquisar Projeto / WO"
                      >
                        <Search className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-black uppercase tracking-widest text-evo-dark/40">PO do Cliente</label>
                    <Input
                      value={selectedOrder.NumAtCard || selectedOrder.U_POCliente || ""}
                      onChange={(e) => {
                        const val = e.target.value;
                        setSelectedOrder({
                          ...selectedOrder,
                          NumAtCard: val,
                          U_POCliente: val
                        });
                      }}
                      placeholder="EX: PO-987654"
                      className="rounded-none border-2 border-evo-dark/10 focus:border-evo-teal h-11 uppercase font-bold text-blue-700"
                    />
                  </div>
                  <div className="space-y-2 md:col-span-2">
                    <label className="text-[10px] font-black uppercase tracking-widest text-evo-dark/40">Data de Vencimento</label>
                    <Input
                      type="date"
                      value={selectedOrder.DocDueDate ? selectedOrder.DocDueDate.split('T')[0] : ""}
                      onChange={(e) => setSelectedOrder({ ...selectedOrder, DocDueDate: e.target.value })}
                      className="rounded-none border-2 border-evo-dark/10 focus:border-evo-teal h-11 font-bold"
                    />
                  </div>
                </div>

                {/* Section for Attachments (PO Cliente, Cotação Qualitech, Email de Aprovação) */}
                <DocumentAttachmentsSection
                  documentType="order"
                  docId={selectedOrder.DocEntry || 'draft'}
                />

                <div className="space-y-4">
                  <div className="flex justify-between items-end px-2">
                    <div>
                      <h3 className="text-sm font-black uppercase tracking-widest">Itens e Linhas do Pedido</h3>
                      <p className="text-[9px] font-bold text-evo-dark/30 uppercase tracking-widest">Total de Itens: {selectedOrder.DocumentLines?.length || 0}</p>
                    </div>
                    <Button onClick={handleAddLine} variant="outline" size="sm" className="rounded-none uppercase text-[9px] font-black border-2 h-9 px-6 hover:bg-evo-dark hover:text-white transition-all">
                      Adicionar Item
                    </Button>
                  </div>

                  <div className="border border-evo-dark/10 overflow-x-auto bg-white shadow-lg">
                    <Table className="min-w-[1380px] w-full">
                      <TableHeader className="bg-evo-dark">
                        <TableRow className="border-none hover:bg-transparent">
                          <TableHead className="text-[9px] font-black uppercase px-3 py-4 text-white/60 min-w-[220px]">Item / Descrição</TableHead>
                          <TableHead className="text-[9px] font-black uppercase px-2 py-4 text-white/60 min-w-[70px] w-[70px] text-center">Quant.</TableHead>
                          <TableHead className="text-[9px] font-black uppercase px-2 py-4 text-white/60 min-w-[95px] w-[95px] text-center">Taxa</TableHead>
                          <TableHead className="text-[9px] font-black uppercase px-2 py-4 text-white/60 min-w-[135px] w-[135px] text-center">Valor Unit.</TableHead>
                          <TableHead className="text-[9px] font-black uppercase px-2 py-4 text-white/60 min-w-[75px] w-[75px] text-center">Desc. %</TableHead>
                          <TableHead className="text-[9px] font-black uppercase px-2 py-4 text-white/60 min-w-[125px] w-[125px]">País (Dim 1)</TableHead>
                          <TableHead className="text-[9px] font-black uppercase px-2 py-4 text-white/60 min-w-[130px] w-[130px]">Empresa (Dim 2)</TableHead>
                          <TableHead className="text-[9px] font-black uppercase px-2 py-4 text-white/60 min-w-[140px] w-[140px]">Unidade (Dim 3)</TableHead>
                          <TableHead className="text-[9px] font-black uppercase px-2 py-4 text-white/60 min-w-[150px] w-[150px]">Projeto / WO (Dim 4)</TableHead>
                          <TableHead className="text-[9px] font-black uppercase px-2 py-4 text-white/60 min-w-[170px]">Receitas (Pessoal / Locação)</TableHead>
                          <TableHead className="text-[9px] font-black uppercase px-2 py-4 text-white/60 min-w-[115px] text-right">Taxas</TableHead>
                          <TableHead className="text-[9px] font-black uppercase px-3 py-4 text-white/60 min-w-[125px] text-right">Total Linha</TableHead>
                          <TableHead className="text-[9px] font-black uppercase px-2 py-4 text-white/60 w-10 min-w-[40px] text-center"></TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {selectedOrder.DocumentLines.map((line: any, idx: number) => {
                          const qty = Number(line.Quantity) || 0;
                          const unitPrice = Number(line.Price ?? line.UnitPrice ?? 0);
                          const lineDiscPct = Number(line.DiscountPercent) || 0;
                          const hasTaxa = line.Taxa !== undefined && line.Taxa !== null && String(line.Taxa).trim() !== '' && parseDecimalInput(line.Taxa) > 0;
                          const taxaVal = hasTaxa ? parseDecimalInput(line.Taxa) : 0;
                          const baseAmount = unitPrice * qty;
                          const taxaAmount = hasTaxa ? (baseAmount * (taxaVal / 100)) : 0;
                          const baseLineCalc = baseAmount + taxaAmount;
                          const lineTotalCalc = baseLineCalc * (1 - lineDiscPct / 100);
                          return (
                            <TableRow key={idx} className="border-evo-bg hover:bg-evo-teal/5 transition-colors">
                              <TableCell className="px-3 py-4 min-w-[220px]">
                                <div className="space-y-1.5">
                                  <div className="flex gap-1.5">
                                    <Input
                                      value={line.ItemCode || ''}
                                      onChange={(e) => updateLine(idx, 'ItemCode', e.target.value)}
                                      className="h-9 rounded-none text-xs border-evo-bg bg-white font-bold text-evo-dark flex-1 min-w-[100px]"
                                      placeholder="CÓDIGO (EX: ITEM-001)"
                                    />
                                    <Button
                                      size="sm"
                                      variant="outline"
                                      className="h-9 w-9 p-0 rounded-none border-evo-bg hover:bg-evo-dark hover:text-white shrink-0"
                                      onClick={() => {
                                        setLineIndexForLookup(idx);
                                        setIsItemLookupOpen(true);
                                      }}
                                      title="Pesquisar Item no SAP"
                                    >
                                      <Search className="w-3.5 h-3.5" />
                                    </Button>
                                  </div>
                                  <div className="space-y-1">
                                    <Input
                                      value={line.ItemDescription || line.ItemName || line.Dscription || ''}
                                      onChange={(e) => {
                                        const val = e.target.value;
                                        updateLine(idx, 'ItemDescription', val);
                                        updateLine(idx, 'ItemName', val);
                                        updateLine(idx, 'Dscription', val);
                                      }}
                                      className="h-8 rounded-none text-xs border-evo-bg bg-white font-semibold text-evo-dark focus:border-evo-teal w-full"
                                      placeholder="Descrição do item ou serviço..."
                                      title={line.ItemDescription || line.ItemName || line.Dscription || ''}
                                    />
                                    {(line.ItemDescription || line.ItemName || line.Dscription) && (
                                      <p className="text-[9px] font-bold text-evo-teal uppercase tracking-tight bg-evo-teal/5 px-2 py-0.5 border-l-2 border-evo-teal break-words">
                                        {line.ItemDescription || line.ItemName || line.Dscription}
                                      </p>
                                    )}
                                  </div>
                                </div>
                              </TableCell>

                              {/* Quantidade */}
                              <TableCell className="px-2 py-4 min-w-[70px] w-[70px]">
                                <DecimalInput
                                  value={Number(line.Quantity) || 0}
                                  onChange={(val) => updateLine(idx, 'Quantity', val)}
                                  allowTimeFormat={false}
                                  placeholder="1"
                                  className="h-10 rounded-none text-xs border-evo-bg text-center font-black w-full"
                                />
                              </TableCell>

                              {/* Taxa */}
                              <TableCell className="px-2 py-4 min-w-[95px] w-[95px]">
                                <div className="relative w-full">
                                  <Input
                                    type="text"
                                    inputMode="decimal"
                                    value={line.Taxa !== undefined && line.Taxa !== null ? String(line.Taxa).replace('.', ',') : ''}
                                    onChange={(e) => {
                                      const raw = e.target.value;
                                      if (raw === '') {
                                        updateLine(idx, 'Taxa', '');
                                        return;
                                      }
                                      if (/^[-0-9.,]*$/.test(raw)) {
                                        updateLine(idx, 'Taxa', raw);
                                      }
                                    }}
                                    placeholder="0%"
                                    className="h-10 rounded-none text-xs border-evo-bg text-center font-bold w-full bg-white pr-5"
                                    title="Taxa percentual aplicada sobre o valor unitário: (Valor Unit. * Taxa%) * Quant."
                                  />
                                  {line.Taxa !== undefined && line.Taxa !== null && String(line.Taxa).trim() !== '' && (
                                    <span className="absolute right-1.5 top-1/2 -translate-y-1/2 text-[10px] font-black text-evo-teal pointer-events-none">%</span>
                                  )}
                                </div>
                              </TableCell>

                              {/* Valor Unitário */}
                              <TableCell className="px-2 py-4 min-w-[135px] w-[135px]">
                                <div className="relative w-full">
                                  <span className="absolute left-2 top-1/2 -translate-y-1/2 text-[10px] font-black text-evo-dark/40 z-10 pointer-events-none">R$</span>
                                  <DecimalInput
                                    value={Number(line.Price ?? line.UnitPrice ?? 0)}
                                    onChange={(val) => {
                                      updateLine(idx, 'Price', val);
                                      updateLine(idx, 'UnitPrice', val);
                                    }}
                                    allowTimeFormat={false}
                                    placeholder="0,00"
                                    className="h-10 rounded-none text-xs border-evo-bg pl-7 pr-2 text-right font-bold w-full focus:border-evo-teal bg-white"
                                  />
                                </div>
                              </TableCell>

                              {/* Desconto % */}
                              <TableCell className="px-2 py-4 min-w-[75px] w-[75px]">
                                <div className="relative w-full">
                                  <Input
                                    type="number"
                                    min="0"
                                    max="100"
                                    step="0.5"
                                    value={line.DiscountPercent ?? 0}
                                    onChange={(e) => updateLine(idx, 'DiscountPercent', Math.min(100, Math.max(0, parseFloat(e.target.value) || 0)))}
                                    className="h-10 rounded-none text-xs border-evo-bg text-center font-bold w-full"
                                    placeholder="0%"
                                  />
                                </div>
                              </TableCell>
                              {/* Dim 1: País (CostingCode) */}
                              <TableCell className="px-2 py-4 min-w-[125px] w-[125px]">
                                <select
                                  value={line.CostingCode || 'BR'}
                                  onChange={(e) => updateLine(idx, 'CostingCode', e.target.value)}
                                  className="h-10 w-full rounded-none text-[10px] font-bold border border-evo-bg bg-white px-2 uppercase"
                                  title="Dimensão 1: País (CostingCode)"
                                >
                                  {!costCenters.some(cc => Number(cc.InWhichDimension) === 1 && cc.FactorCode === 'BR') && (
                                    <option value="BR">BR - Brasil</option>
                                  )}
                                  {costCenters.filter(cc => Number(cc.InWhichDimension) === 1).map((cc) => (
                                    <option key={cc.FactorCode} value={cc.FactorCode}>
                                      {cc.FactorCode} - {cc.FactorDescription}
                                    </option>
                                  ))}
                                  {line.CostingCode && !['BR', ...costCenters.filter(cc => Number(cc.InWhichDimension) === 1).map(c => c.FactorCode)].includes(line.CostingCode) && (
                                    <option value={line.CostingCode}>{line.CostingCode}</option>
                                  )}
                                </select>
                              </TableCell>

                              {/* Dim 2: Empresa (CostingCode2) */}
                              <TableCell className="px-2 py-4 min-w-[130px] w-[130px]">
                                <select
                                  value={line.CostingCode2 || 'MATRIZ'}
                                  onChange={(e) => updateLine(idx, 'CostingCode2', e.target.value)}
                                  className="h-10 w-full rounded-none text-[10px] font-bold border border-evo-bg bg-white px-2 uppercase"
                                  title="Dimensão 2: Empresa (CostingCode2)"
                                >
                                  {!costCenters.some(cc => Number(cc.InWhichDimension) === 2 && cc.FactorCode === 'MATRIZ') && (
                                    <option value="MATRIZ">MATRIZ - Qualitech Matriz</option>
                                  )}
                                  {costCenters.filter(cc => Number(cc.InWhichDimension) === 2).map((cc) => (
                                    <option key={cc.FactorCode} value={cc.FactorCode}>
                                      {cc.FactorCode} - {cc.FactorDescription}
                                    </option>
                                  ))}
                                  {line.CostingCode2 && !['MATRIZ', ...costCenters.filter(cc => Number(cc.InWhichDimension) === 2).map(c => c.FactorCode)].includes(line.CostingCode2) && (
                                    <option value={line.CostingCode2}>{line.CostingCode2}</option>
                                  )}
                                </select>
                              </TableCell>

                              {/* Dim 3: Unidade / Operação (CostingCode3) */}
                              <TableCell className="px-2 py-4 min-w-[140px] w-[140px]">
                                <select
                                  value={line.CostingCode3 || 'OPER_OFF'}
                                  onChange={(e) => updateLine(idx, 'CostingCode3', e.target.value)}
                                  className="h-10 w-full rounded-none text-[10px] font-bold border border-evo-bg bg-white px-2 uppercase"
                                  title="Dimensão 3: Unidade / Operação (CostingCode3)"
                                >
                                  {!costCenters.some(cc => Number(cc.InWhichDimension) === 3 && cc.FactorCode === 'OPER_OFF') && (
                                    <option value="OPER_OFF">OPER_OFF - Operações Offshore</option>
                                  )}
                                  {costCenters.filter(cc => Number(cc.InWhichDimension) === 3).map((cc) => (
                                    <option key={cc.FactorCode} value={cc.FactorCode}>
                                      {cc.FactorCode} - {cc.FactorDescription}
                                    </option>
                                  ))}
                                  {line.CostingCode3 && !['OPER_OFF', ...costCenters.filter(cc => Number(cc.InWhichDimension) === 3).map(c => c.FactorCode)].includes(line.CostingCode3) && (
                                    <option value={line.CostingCode3}>{line.CostingCode3}</option>
                                  )}
                                </select>
                              </TableCell>

                              {/* Dim 4: Projeto / WO (CostingCode4) */}
                              <TableCell className="px-2 py-4 min-w-[150px] w-[150px]">
                                <select
                                  value={line.CostingCode4 || line.ProjectCode || selectedOrder.CostingCode4 || selectedOrder.U_Projeto || 'BASE'}
                                  onChange={(e) => {
                                    const val = e.target.value;
                                    setSelectedOrder((prev: any) => {
                                      if (!prev) return prev;
                                      const newLines = [...(prev.DocumentLines || [])];
                                      if (newLines[idx]) {
                                        newLines[idx] = {
                                          ...newLines[idx],
                                          CostingCode4: val,
                                          ProjectCode: val
                                        };
                                      }
                                      return { ...prev, DocumentLines: newLines };
                                    });
                                  }}
                                  className="h-10 w-full rounded-none text-[10px] font-bold border border-evo-bg bg-white px-2 uppercase"
                                  title="Dimensão 4: Projeto / WO (CostingCode4)"
                                >
                                  <option value="">Nenhum Projeto</option>
                                  {projects.map((p) => (
                                    <option key={p.Code} value={p.Code}>
                                      {p.Code} - {p.Name}
                                    </option>
                                  ))}
                                  {line.CostingCode4 && !projects.some(p => p.Code === line.CostingCode4) && (
                                    <option value={line.CostingCode4}>{line.CostingCode4}</option>
                                  )}
                                </select>
                              </TableCell>
                              <TableCell className="px-2 py-4 min-w-[170px] w-[170px]">
                                {(() => {
                                  const taxaNum = line.Taxa !== undefined && line.Taxa !== null && String(line.Taxa).trim() !== ''
                                    ? parseDecimalInput(line.Taxa)
                                    : (Number(line.CommisionPercent ?? line.CommissionPercent ?? line.Commission) || 0);
                                  const hasTaxa = taxaNum > 0;
                                  const nItemVal = hasTaxa ? '' : (line.U_nItem || line.U_nITEM);
                                  const itemLocVal = hasTaxa ? '' : (line.U_ItemLoc || line.U_ITEMLOC);
                                  return (
                                    <div className="flex items-center gap-4">
                                      <div className="flex flex-col gap-0.5">
                                        <span className="text-[8px] font-black text-evo-dark/30 uppercase tracking-tighter">Pessoal</span>
                                        <div className="flex items-center gap-1.5">
                                          <Button
                                            size="sm"
                                            variant="ghost"
                                            disabled={hasTaxa}
                                            className={`h-7 w-7 p-0 border rounded-none transition-all ${hasTaxa
                                                ? 'bg-slate-50 border-slate-200 text-slate-300 cursor-not-allowed'
                                                : nItemVal
                                                  ? 'bg-evo-teal/20 border-evo-teal text-evo-teal'
                                                  : 'bg-rose-50 border-rose-200 text-rose-500 hover:bg-rose-100'
                                              }`}
                                            onClick={() => {
                                              if (hasTaxa) {
                                                toast.info('Item com taxa aplicada: receitas de pessoal e locação não se aplicam a esta linha.');
                                                return;
                                              }
                                              setActiveLineIndex(idx);
                                              setIsPersCostModalOpen(true);
                                            }}
                                            title={hasTaxa ? 'Item tarifado por taxa de comissão' : nItemVal ? `Custo de pessoal #${nItemVal}` : 'Lançar custo de pessoal individual'}
                                          >
                                            <User className="w-3 h-3" />
                                          </Button>
                                          <span className={`text-[8px] font-black uppercase ${hasTaxa ? 'text-slate-400' : nItemVal ? 'text-evo-teal font-mono' : 'text-rose-400'}`}>
                                            {nItemVal ? `#${nItemVal}` : 'S/ RECEITA'}
                                          </span>
                                        </div>
                                      </div>

                                      <div className="w-[1px] h-7 bg-evo-bg" />

                                      <div className="flex flex-col gap-0.5">
                                        <span className="text-[8px] font-black text-evo-dark/30 uppercase tracking-tighter">Locação</span>
                                        <div className="flex items-center gap-1.5">
                                          <Button
                                            size="sm"
                                            variant="ghost"
                                            disabled={hasTaxa}
                                            className={`h-7 w-7 p-0 border rounded-none transition-all ${hasTaxa
                                                ? 'bg-slate-50 border-slate-200 text-slate-300 cursor-not-allowed'
                                                : itemLocVal
                                                  ? 'bg-evo-teal/20 border-evo-teal text-evo-teal'
                                                  : 'bg-indigo-50 border-indigo-200 text-indigo-500 hover:bg-indigo-100'
                                              }`}
                                            onClick={() => {
                                              if (hasTaxa) {
                                                toast.info('Item com taxa aplicada: receitas de pessoal e locação não se aplicam a esta linha.');
                                                return;
                                              }
                                              setActiveLineIndex(idx);
                                              setIsRentalCostModalOpen(true);
                                            }}
                                            title={hasTaxa ? 'Item tarifado por taxa de comissão' : itemLocVal ? `Custo de locação #${itemLocVal}` : 'Lançar custo de locação individual'}
                                          >
                                            <Truck className="w-3 h-3" />
                                          </Button>
                                          <span className={`text-[8px] font-black uppercase ${hasTaxa ? 'text-slate-400' : itemLocVal ? 'text-evo-teal font-mono' : 'text-indigo-400'}`}>
                                            {itemLocVal ? `#${itemLocVal}` : 'S/ RECEITA'}
                                          </span>
                                        </div>
                                      </div>
                                    </div>
                                  );
                                })()}
                              </TableCell>
                              <TableCell className="px-2 py-4 font-black text-xs text-right text-evo-teal bg-evo-teal/5 min-w-[115px] w-[115px]">
                                <div>
                                  R$ {taxaAmount.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                  {hasTaxa ? (
                                    <span className="block text-[8px] font-bold text-evo-dark/60 font-mono">
                                      (Taxa {taxaVal}%)
                                    </span>
                                  ) : (
                                    <span className="block text-[8px] font-bold text-slate-400 font-mono">-</span>
                                  )}
                                </div>
                              </TableCell>
                              <TableCell className="px-3 py-4 font-black text-xs text-right text-evo-dark bg-evo-bg/10 min-w-[130px] w-[130px]">
                                <div>
                                  R$ {lineTotalCalc.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                  {hasTaxa && (
                                    <span className="block text-[8px] font-bold text-evo-teal font-mono">
                                      (R$ {baseAmount.toLocaleString('pt-BR', { minimumFractionDigits: 0 })} + R$ {taxaAmount.toLocaleString('pt-BR', { minimumFractionDigits: 0 })})
                                    </span>
                                  )}
                                  {lineDiscPct > 0 && (
                                    <span className="block text-[8px] font-bold text-rose-500 font-mono">
                                      (-{lineDiscPct}%)
                                    </span>
                                  )}
                                </div>
                              </TableCell>
                              <TableCell className="px-2 py-4 text-center w-10 min-w-[40px]">
                                {selectedOrder.DocumentLines.length > 1 && (
                                  <button onClick={() => handleRemoveLine(idx)} className="p-1.5 text-rose-500 hover:bg-rose-50 rounded-none transition-colors" title="Remover Linha">
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                )}
                              </TableCell>
                            </TableRow>
                          );
                        })}
                      </TableBody>
                    </Table>
                  </div>
                </div>

                {/* Resumo Financeiro & Lançamento de Descontos do Pedido */}
                {(() => {
                  const orderSubtotal = (selectedOrder.DocumentLines || []).reduce((acc: number, l: any) => {
                    const qty = Number(l.Quantity) || 0;
                    const price = Number(l.Price ?? l.UnitPrice ?? 0);
                    const lineDisc = Number(l.DiscountPercent) || 0;
                    const hasTaxa = l.Taxa !== undefined && l.Taxa !== null && String(l.Taxa).trim() !== '' && parseDecimalInput(l.Taxa) > 0;
                    const taxaVal = hasTaxa ? parseDecimalInput(l.Taxa) : 0;
                    const baseAmount = price * qty;
                    const taxaAmount = hasTaxa ? (baseAmount * (taxaVal / 100)) : 0;
                    const baseCalc = baseAmount + taxaAmount;
                    return acc + (baseCalc * (1 - lineDisc / 100));
                  }, 0);

                  const orderDiscPct = Number(selectedOrder.DiscountPercent) || 0;
                  const orderDiscVal = (selectedOrder.TotalDiscount !== undefined && Number(selectedOrder.TotalDiscount) > 0 && orderDiscPct === 0)
                    ? Number(selectedOrder.TotalDiscount)
                    : (orderSubtotal * (orderDiscPct / 100));
                  const orderTotal = Math.max(0, orderSubtotal - orderDiscVal);

                  return (
                    <div className="bg-white border-2 border-evo-dark/10 p-6 space-y-4 shadow-sm">
                      <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-3 border-b border-evo-bg pb-3">
                        <div>
                          <div className="flex items-center gap-2">
                            <h4 className="text-xs font-black uppercase tracking-widest text-evo-dark">Lançamento de Desconto & Resumo Financeiro</h4>
                            <span className="px-2 py-0.5 bg-emerald-100 text-emerald-800 text-[9px] font-black uppercase tracking-tighter">Pedido de Venda</span>
                          </div>
                          <p className="text-[9px] font-bold text-evo-dark/40 uppercase">Preencha o percentual ou valor de desconto aplicado neste pedido de venda</p>
                        </div>
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="text-[9px] font-black uppercase text-evo-dark/40 mr-1">Atalhos:</span>
                          {[0, 3, 5, 8, 10, 15].map((pct) => (
                            <Button
                              key={pct}
                              type="button"
                              size="sm"
                              variant="outline"
                              className={`h-7 px-2.5 text-[9px] font-black rounded-none border transition-all ${orderDiscPct === pct
                                  ? 'bg-evo-teal text-white border-evo-teal shadow-sm'
                                  : 'border-evo-bg hover:bg-evo-dark hover:text-white'
                                }`}
                              onClick={() => {
                                const val = (orderSubtotal * pct) / 100;
                                setSelectedOrder({
                                  ...selectedOrder,
                                  DiscountPercent: pct,
                                  TotalDiscount: val,
                                  DocTotal: Math.max(0, orderSubtotal - val)
                                });
                              }}
                            >
                              {pct === 0 ? 'Sem Desconto' : `${pct}%`}
                            </Button>
                          ))}
                        </div>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 items-center">
                        <div className="p-3 bg-evo-bg/20 border border-evo-bg">
                          <span className="text-[9px] font-black uppercase text-evo-dark/40 block">Subtotal dos Itens</span>
                          <span className="text-lg font-black text-evo-dark font-mono">
                            R$ {orderSubtotal.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                          </span>
                        </div>

                        <div className="space-y-1">
                          <div className="flex justify-between items-center">
                            <Label className="text-[9px] font-black uppercase text-evo-dark/60">Desconto do Documento (%)</Label>
                            <span className="text-[8px] font-bold text-evo-teal">Percentual</span>
                          </div>
                          <div className="relative">
                            <Input
                              type="number"
                              step="0.1"
                              min="0"
                              max="100"
                              value={selectedOrder.DiscountPercent ?? 0}
                              onChange={(e) => {
                                const pct = Math.min(100, Math.max(0, parseFloat(e.target.value) || 0));
                                const val = (orderSubtotal * pct) / 100;
                                setSelectedOrder({
                                  ...selectedOrder,
                                  DiscountPercent: pct,
                                  TotalDiscount: val,
                                  DocTotal: Math.max(0, orderSubtotal - val)
                                });
                              }}
                              className="rounded-none h-10 border-evo-bg font-bold pr-8"
                              placeholder="0.0"
                            />
                            <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-black text-evo-dark/40">%</span>
                          </div>
                        </div>

                        <div className="space-y-1">
                          <div className="flex justify-between items-center">
                            <Label className="text-[9px] font-black uppercase text-evo-dark/60">Desconto do Documento (R$)</Label>
                            <span className="text-[8px] font-bold text-rose-500">Valor em Moeda</span>
                          </div>
                          <div className="relative">
                            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-black text-evo-dark/40">R$</span>
                            <Input
                              type="number"
                              step="0.01"
                              min="0"
                              value={orderDiscVal > 0 ? orderDiscVal : ''}
                              onChange={(e) => {
                                const val = Math.max(0, parseFloat(e.target.value) || 0);
                                const pct = orderSubtotal > 0 ? (val / orderSubtotal) * 100 : 0;
                                setSelectedOrder({
                                  ...selectedOrder,
                                  DiscountPercent: Math.round(pct * 100) / 100,
                                  TotalDiscount: val,
                                  DocTotal: Math.max(0, orderSubtotal - val)
                                });
                              }}
                              className="rounded-none h-10 border-evo-bg font-bold pl-8 text-rose-600 font-mono"
                              placeholder="0,00"
                            />
                          </div>
                        </div>

                        <div className="p-3 bg-evo-dark text-white border-l-4 border-evo-teal shadow-md">
                          <span className="text-[9px] font-black uppercase text-white/50 block">Total Geral Líquido</span>
                          <span className="text-xl font-black text-evo-teal font-mono">
                            R$ {orderTotal.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })()}

                <div className="space-y-2">
                  <label className="text-[10px] font-black uppercase tracking-widest text-evo-dark/40">Observações do Pedido</label>
                  <textarea
                    value={selectedOrder.Comments || ""}
                    onChange={(e) => setSelectedOrder({ ...selectedOrder, Comments: e.target.value })}
                    className="w-full min-h-[100px] p-4 rounded-none border-2 border-evo-dark/10 focus:border-evo-teal transition-colors text-sm"
                  />
                </div>
              </div>
            )}
          </div>

          <div className="bg-white p-8 border-t border-evo-dark/10 flex justify-end gap-4 shadow-2xl shrink-0">
            {selectedOrder?.DocEntry && (
              <Button
                type="button"
                variant="outline"
                onClick={() => handleOpenPrintLayout(selectedOrder)}
                className="rounded-none uppercase text-[10px] font-black border-2 border-evo-teal text-evo-teal hover:bg-evo-teal hover:text-white px-6 h-12 flex items-center gap-2"
              >
                <Printer className="w-4 h-4" />
                Visualizar Impressão (PDF)
              </Button>
            )}
            <Button variant="outline" onClick={() => setShowConfirmClose(true)} className="rounded-none uppercase text-[10px] font-black border-2 px-10">Fechar</Button>
            <Button
              onClick={handleSaveOrder}
              disabled={isSaving}
              className="evo-button-primary rounded-none px-12 h-12 shadow-lg"
            >
              {isSaving ? 'Gravando Pedido...' : 'Salvar Pedido de Venda'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <ConfirmCloseModal
        isOpen={showConfirmClose}
        onConfirm={() => {
          setShowConfirmClose(false);
          setIsModalOpen(false);
        }}
        onCancel={() => setShowConfirmClose(false)}
      />

      {/* Customer Lookup Dialog */}
      <LookupDialog
        isOpen={isBPLookupOpen}
        onClose={() => setIsBPLookupOpen(false)}
        title="Pesquisar Cliente / Parceiro"
        placeholder="Digite o código ou razão social..."
        onSelect={(bp: any) => {
          setSelectedOrder((prev: any) => {
            if (!prev) return prev;
            return {
              ...prev,
              CardCode: bp.CardCode,
              CardName: bp.CardName
            };
          });
          setIsBPLookupOpen(false);
        }}
        searchFn={sapService.getBusinessPartners}
        renderItem={(bp: any) => (
          <div className="flex justify-between items-center w-full">
            <span className="font-black text-xs">{bp.CardCode}</span>
            <span className="text-[10px] font-bold text-evo-dark/40 uppercase">{bp.CardName}</span>
          </div>
        )}
      />

      {/* Project / WO Lookup Dialog */}
      <LookupDialog
        isOpen={isProjectLookupOpen}
        onClose={() => setIsProjectLookupOpen(false)}
        title="Pesquisar Projeto / WO (Dimensão 4)"
        placeholder="Digite o código ou nome do projeto..."
        onSelect={(p: any) => {
          const projCode = p.Code || p.ProjectCode || p.CenterCode || '';
          setSelectedOrder((prev: any) => {
            if (!prev) return prev;
            const updatedLines = (prev.DocumentLines || []).map((l: any) => ({
              ...l,
              CostingCode4: projCode,
              ProjectCode: projCode
            }));
            return {
              ...prev,
              U_Projeto: projCode,
              Project: projCode,
              ProjectCode: projCode,
              CostingCode4: projCode,
              DocumentLines: updatedLines
            };
          });
          toast.success(`Projeto "${projCode}" aplicado com sucesso ao cabeçalho e às linhas do pedido!`);
          setIsProjectLookupOpen(false);
        }}
        searchFn={async (query: string) => {
          try {
            const all = projects.length > 0 ? projects : await sapService.getProjects();
            if (!query.trim()) return all;
            const term = normalizeSearchText(query);
            return all.filter((p: any) =>
              normalizeSearchText(p.Code).includes(term) ||
              normalizeSearchText(p.Name).includes(term)
            );
          } catch {
            return projects;
          }
        }}
        renderItem={(p: any) => (
          <div className="flex justify-between items-center w-full">
            <span className="font-black text-xs text-evo-dark group-hover:text-evo-teal">{p.Code}</span>
            <span className="text-[11px] font-bold text-evo-dark/60 uppercase truncate max-w-[280px]">{p.Name}</span>
          </div>
        )}
      />

      {/* Item Lookup Dialog */}
      <LookupDialog
        isOpen={isItemLookupOpen}
        onClose={() => setIsItemLookupOpen(false)}
        title="Pesquisar Item"
        placeholder="Digite o código ou nome do item..."
        onSelect={async (item: any) => {
          if (lineIndexForLookup !== null) {
            const targetIdx = lineIndexForLookup;
            const desc = item.ItemName || item.ItemDescription || '';

            // Check PriceList 1 in itemPrices if already attached, or query SAP PriceLists(1)
            let unitPrice = 0;
            let foundPrice = false;

            if (Array.isArray(item.ItemPrices)) {
              const p1 = item.ItemPrices.find((p: any) => Number(p.PriceList) === 1);
              if (p1 && Number(p1.Price) > 0) {
                unitPrice = Number(p1.Price);
                foundPrice = true;
              }
            }

            if (!foundPrice && item.ItemCode) {
              try {
                const priceInfo = await sapService.getItemPriceList1(item.ItemCode);
                if (priceInfo.foundInList1 && Number(priceInfo.price) > 0) {
                  unitPrice = Number(priceInfo.price);
                  foundPrice = true;
                }
              } catch (e) {
                console.warn('Erro ao consultar preço da Lista 1:', e);
              }
            }

            if (!foundPrice || unitPrice === 0) {
              toast.warning(`Atenção: O item "${item.ItemCode} - ${desc}" não consta na Lista de Preço padrão (Lista 1) ou possui valor zerado.`, {
                duration: 6000
              });
            } else {
              toast.success(`Item "${item.ItemCode}" selecionado com preço da Lista de Preço 1: R$ ${unitPrice.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`);
            }

            setSelectedOrder((prev: any) => {
              if (!prev) return prev;
              const newLines = [...(prev.DocumentLines || [])];
              if (targetIdx >= 0 && targetIdx < newLines.length) {
                const proj = prev.CostingCode4 || prev.U_Projeto || prev.Project || prev.ProjectCode || 'BASE';
                newLines[targetIdx] = {
                  ...newLines[targetIdx],
                  ItemCode: item.ItemCode,
                  ItemDescription: desc,
                  ItemName: desc,
                  Dscription: desc,
                  Price: unitPrice,
                  UnitPrice: unitPrice,
                  CostingCode4: newLines[targetIdx].CostingCode4 || proj,
                  ProjectCode: resolveSapFinancialProject(newLines[targetIdx].ProjectCode) || resolveSapFinancialProject(proj) || ''
                };
              }
              return { ...prev, DocumentLines: newLines };
            });
          }
          setIsItemLookupOpen(false);
        }}
        searchFn={sapService.getItems}
        renderItem={(item: any) => (
          <div className="flex flex-col sm:flex-row sm:justify-between sm:items-start gap-2 w-full">
            <span className="font-black text-xs text-evo-teal shrink-0">{item.ItemCode}</span>
            <span className="text-[11px] font-bold text-evo-dark uppercase whitespace-normal break-words leading-snug sm:text-right">{item.ItemName}</span>
          </div>
        )}
      />

      {/* Personnel Cost Sub-Modal */}
      <PersonnelCostModal
        isOpen={isPersCostModalOpen}
        onClose={() => setIsPersCostModalOpen(false)}
        docEntry={selectedOrder?.DocEntry}
        lineIndex={activeLineIndex}
        existingCode={activeLineIndex !== null && selectedOrder?.DocumentLines?.[activeLineIndex] ? (selectedOrder.DocumentLines[activeLineIndex].U_nItem || selectedOrder.DocumentLines[activeLineIndex].U_nITEM) : null}
        onSaved={(code, calculatedTotal, measurementData) => {
          if (activeLineIndex !== null) {
            handleSavePersonnelMeasurement(activeLineIndex, code, calculatedTotal, measurementData);
          }
          setIsPersCostModalOpen(false);
        }}
      />

      {/* Rental Cost Sub-Modal */}
      <RentalCostModal 
        isOpen={isRentalCostModalOpen} 
        onClose={() => setIsRentalCostModalOpen(false)}
        docEntry={selectedOrder?.DocEntry}
        lineIndex={activeLineIndex}
        existingCode={activeLineIndex !== null && selectedOrder?.DocumentLines?.[activeLineIndex] ? (selectedOrder.DocumentLines[activeLineIndex].U_ItemLoc || selectedOrder.DocumentLines[activeLineIndex].U_ITEMLOC) : null}
        itemDescription={activeLineIndex !== null && selectedOrder?.DocumentLines?.[activeLineIndex] ? (selectedOrder.DocumentLines[activeLineIndex].ItemDescription || selectedOrder.DocumentLines[activeLineIndex].ItemName || selectedOrder.DocumentLines[activeLineIndex].Dscription || '') : ''}
        itemCode={activeLineIndex !== null && selectedOrder?.DocumentLines?.[activeLineIndex] ? selectedOrder.DocumentLines[activeLineIndex].ItemCode : ''}
        initialUnitPrice={activeLineIndex !== null && selectedOrder?.DocumentLines?.[activeLineIndex] ? Number(selectedOrder.DocumentLines[activeLineIndex].Price || selectedOrder.DocumentLines[activeLineIndex].UnitPrice || 0) : 0}
        lineQuantity={activeLineIndex !== null && selectedOrder?.DocumentLines?.[activeLineIndex] ? Number(selectedOrder.DocumentLines[activeLineIndex].Quantity || 1) : 1}
        onSaved={(code, calculatedTotal, measurementData) => {
          if (activeLineIndex !== null) {
            handleSaveRentalMeasurement(activeLineIndex, code, calculatedTotal, measurementData);
          }
          setIsRentalCostModalOpen(false);
        }}
      />

      {/* Sales Order Print Layout Modal */}
      <SalesOrderPrintModal 
        isOpen={isPrintModalOpen}
        onClose={() => setIsPrintModalOpen(false)}
        order={orderForPrint}
        userEmail={userEmail}
        onEdit={(order) => {
          setIsPrintModalOpen(false);
          handleEdit(order);
        }}
      />
    </motion.div>
  );
}

// Helper to normalize search text for accent-insensitive and case-insensitive matching
const normalizeSearchText = (str: any) => 
  String(str || '')
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();

// Reusable Lookup Dialog
function LookupDialog({ isOpen, onClose, title, placeholder, onSelect, searchFn, renderItem }: any) {
  const [searchTerm, setSearchTerm] = useState('');
  const [rawResults, setRawResults] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isSelecting, setIsSelecting] = useState(false);
  const [selectedItemCode, setSelectedItemCode] = useState<string | null>(null);

  const loadData = async (query = '') => {
    setIsLoading(true);
    try {
      const data = await searchFn(query);
      setRawResults(Array.isArray(data) ? data : []);
    } catch (error) {
      console.warn('Erro ao buscar dados no lookup:', error);
      toast.error('Erro ao buscar dados.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      setSearchTerm('');
      setIsSelecting(false);
      setSelectedItemCode(null);
      loadData('');
    } else {
      setSearchTerm('');
      setRawResults([]);
      setIsSelecting(false);
      setSelectedItemCode(null);
    }
  }, [isOpen]);

  // Debounced auto-search on typing so typing "locacao" or "mosquetao" triggers global SAP search
  useEffect(() => {
    if (!isOpen) return;
    const trimmed = searchTerm.trim();
    if (!trimmed) {
      const timer = setTimeout(() => loadData(''), 250);
      return () => clearTimeout(timer);
    }

    const timer = setTimeout(() => {
      loadData(trimmed);
    }, 350);

    return () => clearTimeout(timer);
  }, [searchTerm, isOpen]);

  const handleSearch = async () => {
    loadData(searchTerm.trim());
  };

  // Real-time in-memory filter of loaded list with accent-insensitive matching
  const filteredResults = useMemo(() => {
    if (!searchTerm.trim()) return rawResults;
    const tokens = searchTerm.trim().split(/\s+/).map(t => normalizeSearchText(t)).filter(Boolean);
    if (tokens.length === 0) return rawResults;
    return rawResults.filter((item: any) => {
      const code = normalizeSearchText(item.CardCode || item.ItemCode || item.Code || item.FactorCode || item.CenterCode || '');
      const name = normalizeSearchText(item.CardName || item.ItemName || item.Name || item.Description || item.ItemDescription || item.FactorDescription || item.CenterName || '');
      return tokens.every(token => code.includes(token) || name.includes(token));
    });
  }, [rawResults, searchTerm]);

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !isSelecting && onClose()}>
      <DialogContent className="sm:max-w-xl w-[95vw] rounded-none border-t-4 border-evo-teal shadow-2xl">
        <DialogHeader>
          <div className="flex justify-between items-center pr-4">
            <DialogTitle className="uppercase tracking-tight font-black text-sm text-evo-dark">{title}</DialogTitle>
            <span className="text-[9px] font-bold text-evo-teal uppercase bg-evo-teal/10 px-2 py-0.5">
              {isLoading ? 'Pesquisando no SAP...' : `${filteredResults.length} Encontrado(s)`}
            </span>
          </div>
        </DialogHeader>
        <div className="space-y-4 py-4">
          <div className="flex gap-2">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-evo-dark/30" />
              <Input 
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
                placeholder={placeholder || 'Digite para filtrar ou buscar...'}
                className="rounded-none h-10 border-evo-bg font-bold pl-9 text-xs"
                autoFocus
              />
            </div>
            <Button onClick={handleSearch} disabled={isLoading || isSelecting} className="evo-button-primary h-10 rounded-none px-4" title="Buscar no Servidor">
              {isLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
            </Button>
          </div>
          
          <div className="max-h-[360px] overflow-y-auto border border-evo-bg divide-y divide-evo-bg bg-white">
            {isLoading && rawResults.length === 0 ? (
              <div className="p-8 text-center text-[10px] font-bold text-evo-dark/40 uppercase tracking-widest flex items-center justify-center gap-2">
                <Loader2 className="w-4 h-4 animate-spin text-evo-teal" />
                Pesquisando itens no SAP...
              </div>
            ) : filteredResults.length === 0 ? (
              <div className="p-8 text-center text-[10px] font-bold text-evo-dark/30 uppercase tracking-widest">
                {searchTerm ? 'Nenhum resultado encontrado para o filtro' : 'Nenhum registro disponível'}
              </div>
            ) : filteredResults.map((item, idx) => {
              const itemKey = item.CardCode || item.ItemCode || item.Code || idx;
              const isItemBusy = isSelecting && selectedItemCode === itemKey;
              return (
                <button 
                  key={idx}
                  type="button"
                  disabled={isSelecting}
                  onClick={async () => {
                    setIsSelecting(true);
                    setSelectedItemCode(itemKey);
                    try {
                      await onSelect(item);
                    } finally {
                      setIsSelecting(false);
                      setSelectedItemCode(null);
                    }
                  }}
                  className={`w-full p-3.5 text-left hover:bg-evo-teal/5 transition-colors flex items-center justify-between group cursor-pointer border-l-2 border-transparent hover:border-evo-teal ${isItemBusy ? 'bg-evo-teal/10' : ''}`}
                >
                  <div className="flex-1 min-w-0">
                    {renderItem ? renderItem(item) : (
                      <div className="flex flex-col sm:flex-row sm:justify-between sm:items-start gap-2 w-full">
                        <span className="font-black text-xs text-evo-dark group-hover:text-evo-teal shrink-0">{item.CardCode || item.ItemCode}</span>
                        <span className="text-[11px] font-bold text-evo-dark/80 uppercase whitespace-normal break-words leading-snug sm:text-right">{item.CardName || item.ItemName}</span>
                      </div>
                    )}
                  </div>
                  {isItemBusy && (
                    <Loader2 className="w-4 h-4 animate-spin text-evo-teal shrink-0 ml-2" />
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

// Sub-components for linking costs
function PersonnelCostModal({ isOpen, onClose, onSaved, docEntry, lineIndex, existingCode }: { 
  isOpen: boolean, 
  onClose: () => void, 
  onSaved: (code: string, calculatedTotal: number, measurementData?: any) => void,
  docEntry?: number,
  lineIndex: number | null,
  existingCode?: string | number | null
}) {
  const initialStartDate = new Date().toISOString().split('T')[0];
  const initialFinalDate = new Date().toISOString().split('T')[0];

  const [showConfirmClose, setShowConfirmClose] = useState(false);
  const isSavedRef = useRef(false);

  const [formData, setFormData] = useState({
    U_DataInicial: initialStartDate,
    U_DataFinal: initialFinalDate,
    U_Colaborador: '',
    U_VlNormal: 0,
    U_StandBy: 0,
    U_QtdDiarias: calculateNormalDiarias(initialStartDate, initialFinalDate, 0, 0),
    U_QtdDiariasSt: 0,
    U_NotNor: 0,
    U_NotNob: 0,
    U_HExtraDiu: 0,
    U_HExtraNot: 0,
    U_HrExtraDiurna: 0,
    U_TxExtraDiurna: 0,
    U_HrExtraNot: 0,
    U_TxExtraNot: 0,
    U_TotalGeral: 0,
    U_QtdDobra: 0,
    U_PercDobra: 50,
    U_Total: 0
  });

  const [isLoading, setIsLoading] = useState(false);
  const [isFetchingExisting, setIsFetchingExisting] = useState(false);
  const [isCollabLookupOpen, setIsCollabLookupOpen] = useState(false);

  // Recalcula Qtd Diárias (Normal) automaticamente fiel à fórmula Excel: =SE(B41="";0;C41-B41+1-K41-L41)
  const updateDatesOrDeductions = (updates: Partial<typeof formData>) => {
    setFormData(prev => {
      const next = { ...prev, ...updates };
      const calculatedNormal = calculateNormalDiarias(
        next.U_DataInicial,
        next.U_DataFinal,
        next.U_QtdDiariasSt,
        next.U_NotNor
      );
      return {
        ...next,
        U_QtdDiarias: calculatedNormal
      };
    });
  };

  useEffect(() => {
    if (!isOpen) return;

    if (existingCode) {
      setIsFetchingExisting(true);
      sapService.getPersonnelCost(String(existingCode))
        .then((existing: any) => {
          if (existing) {
            const start = existing.U_DataInicial ? existing.U_DataInicial.split('T')[0] : initialStartDate;
            const end = existing.U_DataFinal ? existing.U_DataFinal.split('T')[0] : initialFinalDate;
            const vlNormal = Number(existing.U_VlNormal) || 0;
            const diariasNormal = existing.U_QtdDiarias !== undefined && existing.U_QtdDiarias !== null
              ? Number(existing.U_QtdDiarias)
              : calculateNormalDiarias(start, end, Number(existing.U_QtdDiariasSt) || 0, Number(existing.U_NotNor) || 0);
            const diariasStandBy = Number(existing.U_QtdDiariasSt) || 0;
            const notNor = Number(existing.U_NotNor) || 0;
            const notNob = Number(existing.U_NotNob) || 0;
            const hExtraDiu = Number(existing.U_HExtraDiu) || 0;
            const hExtraNot = Number(existing.U_HExtraNot) || 0;
            const hrExtraDiurna = Number(existing.U_HrExtraDiurna) || 0;
            const txExtraDiurna = Number(existing.U_TxExtraDiurna) || 0;
            const hrExtraNot = Number(existing.U_HrExtraNot) || 0;
            const txExtraNot = Number(existing.U_TxExtraNot) || 0;
            const totalGeral = Number(existing.U_TotalGeral) || 0;
            const qtdDobra = Number(existing.U_QtdDobra) || 0;
            const percDobra = Number(existing.U_PercDobra) || 50;
            const total = Number(existing.U_Total) || 0;

            setFormData({
              U_DataInicial: start,
              U_DataFinal: end,
              U_Colaborador: existing.U_Colaborador || '',
              U_VlNormal: vlNormal,
              U_StandBy: Number(existing.U_StandBy) || (vlNormal / 2),
              U_QtdDiarias: diariasNormal,
              U_QtdDiariasSt: diariasStandBy,
              U_NotNor: notNor,
              U_NotNob: notNob,
              U_HExtraDiu: hExtraDiu,
              U_HExtraNot: hExtraNot,
              U_HrExtraDiurna: hrExtraDiurna,
              U_TxExtraDiurna: txExtraDiurna,
              U_HrExtraNot: hrExtraNot,
              U_TxExtraNot: txExtraNot,
              U_TotalGeral: totalGeral,
              U_QtdDobra: qtdDobra,
              U_PercDobra: percDobra,
              U_Total: total
            });
          }
        })
        .catch((err) => {
          console.error('Erro ao buscar custo pessoal existente:', err);
          toast.error(`Não foi possível carregar os dados vinculados #${existingCode}`);
        })
        .finally(() => {
          setIsFetchingExisting(false);
        });
    } else {
      const start = new Date().toISOString().split('T')[0];
      const end = new Date().toISOString().split('T')[0];
      setFormData({
        U_DataInicial: start,
        U_DataFinal: end,
        U_Colaborador: '',
        U_VlNormal: 0,
        U_StandBy: 0,
        U_QtdDiarias: calculateNormalDiarias(start, end, 0, 0),
        U_QtdDiariasSt: 0,
        U_NotNor: 0,
        U_NotNob: 0,
        U_HExtraDiu: 0,
        U_HExtraNot: 0,
        U_HrExtraDiurna: 0,
        U_TxExtraDiurna: 0,
        U_HrExtraNot: 0,
        U_TxExtraNot: 0,
        U_TotalGeral: 0,
        U_QtdDobra: 0,
        U_PercDobra: 50,
        U_Total: 0
      });
    }
  }, [isOpen, existingCode]);

  // Computa o breakdown de custos fiel à planilha Excel e ao SAP
  const currentBreakdown = calculatePersonnelCost({
    valorNormal: formData.U_VlNormal,
    qtdDiariasNormal: formData.U_QtdDiarias,
    qtdDiariasStandBy: formData.U_QtdDiariasSt,
    noturnoNormal: formData.U_NotNor,
    noturnoNob: formData.U_NotNob,
    hExtraDiurna: formData.U_HExtraDiu,
    hExtraNoturna: formData.U_HExtraNot,
    hrExtraDiurna: formData.U_HrExtraDiurna,
    hrExtraNot: formData.U_HrExtraNot,
    qtdDobraColaborador: formData.U_QtdDobra,
    percDobraColaborador: formData.U_PercDobra
  });

  useEffect(() => {
    if (isFetchingExisting) return;
    if (
      formData.U_StandBy !== currentBreakdown.standByRate || 
      formData.U_Total !== currentBreakdown.totalGeral ||
      formData.U_TxExtraDiurna !== currentBreakdown.totalTxExtraDiurna ||
      formData.U_TxExtraNot !== currentBreakdown.totalTxExtraNoturna ||
      formData.U_TotalGeral !== currentBreakdown.totalTaxas
    ) {
      setFormData(prev => ({ 
        ...prev, 
        U_StandBy: currentBreakdown.standByRate, 
        U_Total: currentBreakdown.totalGeral,
        U_TxExtraDiurna: currentBreakdown.totalTxExtraDiurna,
        U_TxExtraNot: currentBreakdown.totalTxExtraNoturna,
        U_TotalGeral: currentBreakdown.totalTaxas
      }));
    }
  }, [
    isFetchingExisting,
    formData.U_VlNormal, 
    formData.U_QtdDiarias, 
    formData.U_QtdDiariasSt, 
    formData.U_NotNor, 
    formData.U_NotNob, 
    formData.U_HExtraDiu, 
    formData.U_HExtraNot,
    formData.U_HrExtraDiurna,
    formData.U_HrExtraNot,
    formData.U_QtdDobra,
    formData.U_PercDobra,
    currentBreakdown.standByRate,
    currentBreakdown.totalGeral,
    currentBreakdown.totalTxExtraDiurna,
    currentBreakdown.totalTxExtraNoturna,
    currentBreakdown.totalTaxas
  ]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    try {
      if (existingCode) {
        // Atualiza registro existente na tabela @CUSTOSPESSOAL
        const cleanCode = String(existingCode).trim();
        const payload = {
          U_DataInicial: formData.U_DataInicial ? `${formData.U_DataInicial}T00:00:00Z` : null,
          U_DataFinal: formData.U_DataFinal ? `${formData.U_DataFinal}T00:00:00Z` : null,
          U_Colaborador: formData.U_Colaborador,
          U_VlNormal: Number(formData.U_VlNormal) || 0,
          U_StandBy: Number(formData.U_StandBy) || 0,
          U_QtdDiarias: Number(formData.U_QtdDiarias) || 0,
          U_QtdDiariasSt: Number(formData.U_QtdDiariasSt) || 0,
          U_NotNor: Number(formData.U_NotNor) || 0,
          U_NotNob: Number(formData.U_NotNob) || 0,
          U_HExtraDiu: Number(formData.U_HExtraDiu) || 0,
          U_HExtraNot: Number(formData.U_HExtraNot) || 0,
          U_HrExtraDiurna: Number(formData.U_HrExtraDiurna) || 0,
          U_TxExtraDiurna: currentBreakdown.totalTxExtraDiurna,
          U_HrExtraNot: Number(formData.U_HrExtraNot) || 0,
          U_TxExtraNot: currentBreakdown.totalTxExtraNoturna,
          U_TotalGeral: currentBreakdown.totalTaxas,
          U_Total: currentBreakdown.totalGeral || Number(formData.U_Total) || 0
        };

        console.log(`Atualizando registro de receita pessoal #${cleanCode} em @CUSTOSPESSOAL:`, payload);
        await sapService.updatePersonnelCost(cleanCode, payload);
        toast.success(`Receita Pessoa #${cleanCode} atualizada com sucesso no SAP!`);
        isSavedRef.current = true;
        onSaved(cleanCode, currentBreakdown.totalGeral, { ...payload, Code: cleanCode, Name: cleanCode });
      } else {
        // Cria novo registro com código sequencial em @CUSTOSPESSOAL
        const newCode = await sapService.getNextPersonnelCostCode();
        const payload = {
          Code: newCode,
          Name: newCode,
          U_DataInicial: formData.U_DataInicial ? `${formData.U_DataInicial}T00:00:00Z` : null,
          U_DataFinal: formData.U_DataFinal ? `${formData.U_DataFinal}T00:00:00Z` : null,
          U_Colaborador: formData.U_Colaborador,
          U_VlNormal: Number(formData.U_VlNormal) || 0,
          U_StandBy: Number(formData.U_StandBy) || 0,
          U_QtdDiarias: Number(formData.U_QtdDiarias) || 0,
          U_QtdDiariasSt: Number(formData.U_QtdDiariasSt) || 0,
          U_NotNor: Number(formData.U_NotNor) || 0,
          U_NotNob: Number(formData.U_NotNob) || 0,
          U_HExtraDiu: Number(formData.U_HExtraDiu) || 0,
          U_HExtraNot: Number(formData.U_HExtraNot) || 0,
          U_HrExtraDiurna: Number(formData.U_HrExtraDiurna) || 0,
          U_TxExtraDiurna: currentBreakdown.totalTxExtraDiurna,
          U_HrExtraNot: Number(formData.U_HrExtraNot) || 0,
          U_TxExtraNot: currentBreakdown.totalTxExtraNoturna,
          U_TotalGeral: currentBreakdown.totalTaxas,
          U_Total: currentBreakdown.totalGeral || Number(formData.U_Total) || 0
        };
        
        console.log(`Criando novo registro em @CUSTOSPESSOAL #${newCode}:`, payload);
        await sapService.createPersonnelCost(payload);
        toast.success(`Receita Pessoa #${newCode} criada e vinculada com sucesso!`);
        isSavedRef.current = true;
        onSaved(newCode, currentBreakdown.totalGeral, { ...payload, Code: newCode, Name: newCode });
      }
    } catch (error: any) {
      console.error('Falha ao salvar receita pessoal:', error.response?.data || error);
      const errorMsg = error.response?.data?.error?.message?.value || 'Erro ao salvar receita pessoal.';
      toast.error(errorMsg);
    } finally {
      setIsLoading(false);
      isSavedRef.current = false;
    }
  };

  return (
    <>
      <Dialog 
        open={isOpen} 
      onOpenChange={(open) => {
        if (!open) {
          if (isSavedRef.current) {
            onClose();
          } else {
            setShowConfirmClose(true);
          }
        }
      }}
    >
      <DialogContent className="sm:max-w-4xl w-[95vw] max-h-[95vh] overflow-y-auto rounded-none border-evo-teal border-t-8 shadow-2xl">
        <DialogHeader>
          <div className="flex items-center justify-between gap-4">
            <DialogTitle className="uppercase tracking-tight font-black flex items-center gap-3">
              <span>{existingCode ? 'Editar Receita Pessoa' : 'Vincular Receita Pessoa'}</span>
              {existingCode && (
                <span className="text-[10px] font-mono font-bold bg-emerald-100 text-emerald-800 border border-emerald-400 px-2.5 py-0.5 tracking-normal">
                  @CUSTOSPESSOAL Code #{existingCode}
                </span>
              )}
            </DialogTitle>
          </div>
          <DialogDescription className="text-[10px] uppercase tracking-widest">
            {existingCode 
              ? `Registro vinculado pelo campo U_nItem (#${existingCode}) na linha do pedido. Alterações atualizam a tabela @CUSTOSPESSOAL.` 
              : 'Lançamento de diárias, horas extras e taxas para esta linha de pedido'}
          </DialogDescription>
        </DialogHeader>

        {isFetchingExisting ? (
          <div className="py-16 flex flex-col items-center justify-center gap-3 text-evo-teal">
            <RotateCw className="w-8 h-8 animate-spin" />
            <p className="text-xs font-black uppercase tracking-widest text-evo-dark">Carregando dados de @CUSTOSPESSOAL (#{existingCode})...</p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-6 py-4">
            <div className="grid grid-cols-2 gap-x-8 gap-y-4">
              <div className="space-y-4">
                <div className="space-y-1.5">
                  <Label className="text-[9px] font-black uppercase tracking-tight text-evo-dark/60">Colaborador</Label>
                  <div className="flex gap-1">
                    <Input 
                      value={formData.U_Colaborador}
                      onChange={(e) => setFormData({ ...formData, U_Colaborador: e.target.value })}
                      className="rounded-none h-10 border-evo-bg flex-1 font-bold"
                      placeholder="Selecione o Colaborador"
                      required
                    />
                    <Button 
                      type="button" 
                      variant="outline" 
                      className="rounded-none h-10 w-10 p-0 border-evo-bg"
                      onClick={() => setIsCollabLookupOpen(true)}
                    >
                      <Search className="w-4 h-4" />
                    </Button>
                  </div>

                  <LookupDialog 
                    isOpen={isCollabLookupOpen}
                    onClose={() => setIsCollabLookupOpen(false)}
                    title="Pesquisar Colaborador (CO)"
                    placeholder="Nome ou código..."
                    onSelect={(collab: any) => {
                      setFormData({ ...formData, U_Colaborador: collab.CardName || collab.CardCode });
                      setIsCollabLookupOpen(false);
                    }}
                    searchFn={sapService.getCollaborators}
                    renderItem={(collab: any) => (
                      <div className="flex justify-between items-center w-full">
                        <span className="font-black text-xs">{collab.CardCode}</span>
                        <span className="text-[10px] font-bold text-evo-dark/40 uppercase">{collab.CardName}</span>
                      </div>
                    )}
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label className="text-[9px] font-black uppercase tracking-tight text-evo-dark/60">Data Inicial</Label>
                    <Input type="date" value={formData.U_DataInicial} onChange={e => updateDatesOrDeductions({ U_DataInicial: e.target.value })} className="rounded-none h-10 border-evo-bg" />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-[9px] font-black uppercase tracking-tight text-evo-dark/60">Data Final</Label>
                    <Input type="date" value={formData.U_DataFinal} onChange={e => updateDatesOrDeductions({ U_DataFinal: e.target.value })} className="rounded-none h-10 border-evo-bg" />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4 border-t border-evo-bg pt-4">
                  <div className="space-y-1.5">
                    <Label className="text-[9px] font-black uppercase tracking-tight text-evo-dark/60">Valor Normal (R$)</Label>
                    <Input type="number" step="0.01" value={formData.U_VlNormal} onChange={e => setFormData({...formData, U_VlNormal: parseFloat(e.target.value) || 0})} className="rounded-none h-10 border-evo-bg font-bold" />
                  </div>
                  <div className="space-y-1.5">
                    <div className="flex justify-between items-center">
                      <Label className="text-[9px] font-black uppercase tracking-tight text-evo-dark/60">Qtd Diárias (Normal)</Label>
                      <span className="text-[8px] font-bold text-evo-teal tracking-tighter" title="Fórmula Excel: =SE(B41=&quot;&quot;;0;C41-B41+1-K41-L41)">Auto (Excel)</span>
                    </div>
                    <Input type="number" step="0.5" value={formData.U_QtdDiarias} onChange={e => setFormData({...formData, U_QtdDiarias: parseFloat(e.target.value) || 0})} className="rounded-none h-10 border-evo-bg font-bold" />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1.5 opacity-60">
                    <Label className="text-[9px] font-black uppercase tracking-tight text-evo-dark/60">Stand-by Rate (R$) - Automático</Label>
                    <Input type="number" step="0.01" value={formData.U_StandBy} readOnly className="rounded-none h-10 border-evo-bg bg-evo-bg/50 cursor-not-allowed font-bold" />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-[9px] font-black uppercase tracking-tight text-evo-dark/60">Qtd Diárias (Stand-by)</Label>
                    <DecimalInput value={formData.U_QtdDiariasSt} onChange={val => updateDatesOrDeductions({ U_QtdDiariasSt: val })} className="rounded-none h-10 border-evo-bg font-bold" />
                  </div>
                </div>
              </div>
              
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label className="text-[9px] font-black uppercase tracking-tight text-evo-dark/60">Noturno Normal</Label>
                    <DecimalInput value={formData.U_NotNor} onChange={val => updateDatesOrDeductions({ U_NotNor: val })} className="rounded-none h-10 border-evo-bg font-bold" />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-[9px] font-black uppercase tracking-tight text-evo-dark/60">Noturno Dobrado</Label>
                    <DecimalInput value={formData.U_NotNob} onChange={val => setFormData({...formData, U_NotNob: val})} className="rounded-none h-10 border-evo-bg font-bold" />
                  </div>
                </div>

                {/* Dobra de Colaborador (Proposta Comercial - 40% ou 50%) */}
                <div className="p-3 bg-amber-500/10 border border-amber-500/30 rounded-none space-y-2">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1.5">
                      <span className="text-[10px] font-black uppercase tracking-tight text-evo-dark">Dobra de Colaborador</span>
                      <span className="text-[8px] font-bold px-1.5 py-0.5 bg-amber-500/20 text-amber-900 border border-amber-500/30 uppercase tracking-tighter">Proposta Comercial</span>
                    </div>
                    <span className="text-[9px] font-bold text-evo-dark/70 font-mono">
                      {formData.U_PercDobra || 50}% da Diária (R$ {((Number(formData.U_VlNormal) * (Number(formData.U_PercDobra) || 50)) / 100).toFixed(2)})
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-3 items-end">
                    <div className="space-y-1">
                      <div className="flex justify-between items-center">
                        <Label className="text-[9px] font-black uppercase tracking-tight text-evo-dark/70">Qtd Dobras</Label>
                        <span className="text-[8px] font-bold text-amber-800">Decimais (ex: 1 ou 1,5)</span>
                      </div>
                      <DecimalInput 
                        value={formData.U_QtdDobra} 
                        onChange={val => setFormData({...formData, U_QtdDobra: val})} 
                        className="rounded-none h-9 border-amber-300 bg-white font-bold" 
                        placeholder="0,0" 
                      />
                    </div>

                    <div className="space-y-1">
                      <Label className="text-[9px] font-black uppercase tracking-tight text-evo-dark/70">Percentual da Proposta</Label>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => setFormData({...formData, U_PercDobra: 40})}
                          className={`flex-1 h-9 text-xs font-black uppercase transition-all border ${
                            formData.U_PercDobra === 40 
                              ? 'bg-amber-600 text-white border-amber-600 shadow-sm' 
                              : 'bg-white text-evo-dark border-evo-bg hover:bg-amber-50'
                          }`}
                        >
                          40%
                        </button>
                        <button
                          type="button"
                          onClick={() => setFormData({...formData, U_PercDobra: 50})}
                          className={`flex-1 h-9 text-xs font-black uppercase transition-all border ${
                            formData.U_PercDobra === 50 
                              ? 'bg-amber-600 text-white border-amber-600 shadow-sm' 
                              : 'bg-white text-evo-dark border-evo-bg hover:bg-amber-50'
                          }`}
                        >
                          50%
                        </button>
                      </div>
                    </div>
                  </div>

                  {Number(formData.U_QtdDobra) > 0 && (
                    <div className="flex justify-between items-center text-[10px] font-bold text-amber-900 bg-amber-100/80 px-2 py-1 border-l-2 border-amber-600">
                      <span>Subtotal Dobra ({formData.U_QtdDobra}x @ {formData.U_PercDobra}%):</span>
                      <span className="font-mono font-black">R$ {currentBreakdown.totalDobraColaborador.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</span>
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <div className="flex justify-between items-center">
                      <Label className="text-[9px] font-black uppercase tracking-tight text-evo-dark/60">HExtraDiu (Total)</Label>
                      <span className="text-[8px] font-bold text-evo-teal tracking-tight" title="Horas no total da linha">Decimais (ex: 2,5)</span>
                    </div>
                    <DecimalInput 
                      value={formData.U_HExtraDiu} 
                      onChange={val => setFormData({...formData, U_HExtraDiu: val})} 
                      className="rounded-none h-10 border-evo-bg font-bold" 
                      placeholder="0,0"
                      title="Ex: 2,5 ou 2.5 ou 2:30"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <div className="flex justify-between items-center">
                      <Label className="text-[9px] font-black uppercase tracking-tight text-evo-dark/60">HExtraNot (Total)</Label>
                      <span className="text-[8px] font-bold text-evo-teal tracking-tight" title="Horas no total da linha">Decimais (ex: 2,5)</span>
                    </div>
                    <DecimalInput 
                      value={formData.U_HExtraNot} 
                      onChange={val => setFormData({...formData, U_HExtraNot: val})} 
                      className="rounded-none h-10 border-evo-bg font-bold" 
                      placeholder="0,0"
                      title="Ex: 2,5 ou 2.5 ou 2:30"
                    />
                  </div>
                </div>

                {/* Seção Taxas Extras SAP (Hr Extra Diurna, TxExtraDiurna, Hr Extra Not, TxExtraNot, Total Taxas) */}
                <div className="p-3 bg-slate-50 border border-slate-200 rounded-none space-y-3">
                  <div className="flex items-center justify-between border-b border-slate-200 pb-1.5">
                    <span className="text-[10px] font-black uppercase tracking-tight text-evo-dark">Taxas Extras SAP (Tabela @CUSTOSPESSOAL)</span>
                    <span className="text-[9px] font-bold font-mono text-evo-teal">Total Taxas: R$ {currentBreakdown.totalTaxas.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</span>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-1">
                      <div className="flex justify-between items-center">
                        <Label className="text-[9px] font-black uppercase tracking-tight text-evo-dark/70">Hr Extra Diurna</Label>
                        <span className="text-[8px] font-bold text-slate-500">Taxa: R$ {currentBreakdown.totalTxExtraDiurna.toFixed(2)}</span>
                      </div>
                      <DecimalInput 
                        value={formData.U_HrExtraDiurna} 
                        onChange={val => setFormData({...formData, U_HrExtraDiurna: val})} 
                        className="rounded-none h-9 border-slate-300 bg-white font-bold" 
                        placeholder="0,0" 
                      />
                    </div>

                    <div className="space-y-1">
                      <div className="flex justify-between items-center">
                        <Label className="text-[9px] font-black uppercase tracking-tight text-evo-dark/70">Hr Extra Not</Label>
                        <span className="text-[8px] font-bold text-slate-500">Taxa: R$ {currentBreakdown.totalTxExtraNoturna.toFixed(2)}</span>
                      </div>
                      <DecimalInput 
                        value={formData.U_HrExtraNot} 
                        onChange={val => setFormData({...formData, U_HrExtraNot: val})} 
                        className="rounded-none h-9 border-slate-300 bg-white font-bold" 
                        placeholder="0,0" 
                      />
                    </div>
                  </div>
                </div>

                <div className="p-4 bg-evo-dark text-white rounded-none mt-2 space-y-2 border-l-4 border-evo-teal">
                  <div className="flex justify-between items-center text-[10px] uppercase text-white/60 font-semibold border-b border-white/10 pb-1">
                    <span>Detalhamento dos Cálculos (Excel / SAP)</span>
                    <span>Multiplicadores</span>
                  </div>
                  <div className="grid grid-cols-2 gap-x-3 gap-y-1 text-[10px]">
                    <div className="flex justify-between text-white/80">
                      <span>Diárias Normais:</span>
                      <span className="font-mono font-bold">R$ {currentBreakdown.totalDiariasNormal.toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between text-white/80">
                      <span>Diárias Stand-by (50%):</span>
                      <span className="font-mono font-bold">R$ {currentBreakdown.totalDiariasStandBy.toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between text-white/80">
                      <span>Noturno Normal (8%):</span>
                      <span className="font-mono font-bold">R$ {currentBreakdown.totalNoturnoNormal.toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between text-white/80">
                      <span>Noturno Dobrado:</span>
                      <span className="font-mono font-bold">R$ {currentBreakdown.totalNoturnoNob.toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between text-amber-300">
                      <span>Dobra Colaborador ({currentBreakdown.percDobraColaborador}%):</span>
                      <span className="font-mono font-bold">R$ {currentBreakdown.totalDobraColaborador.toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between text-white/80">
                      <span>H.E. Diurna (1.5x):</span>
                      <span className="font-mono font-bold">R$ {currentBreakdown.totalHExtraDiurna.toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between text-white/80">
                      <span>H.E. Noturna (1.5x + 8%):</span>
                      <span className="font-mono font-bold">R$ {currentBreakdown.totalHExtraNoturna.toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between text-teal-300">
                      <span>TxExtraDiurna (SAP):</span>
                      <span className="font-mono font-bold">R$ {currentBreakdown.totalTxExtraDiurna.toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between text-teal-300">
                      <span>TxExtraNot (SAP):</span>
                      <span className="font-mono font-bold">R$ {currentBreakdown.totalTxExtraNoturna.toFixed(2)}</span>
                    </div>
                  </div>
                  <div className="pt-2 border-t border-white/10 flex justify-between items-center">
                    <div>
                      <p className="text-[9px] font-black uppercase tracking-[0.2em] text-white/50">Total Geral Previsto (U_Total)</p>
                      <h3 className="text-2xl font-black tracking-tighter text-evo-teal">
                        R$ {currentBreakdown.totalGeral.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                      </h3>
                    </div>
                    <div className="text-right text-[9px] text-white/60">
                      <div>Total Taxas (SAP): <span className="font-mono text-teal-300 font-bold">R$ {currentBreakdown.totalTaxas.toFixed(2)}</span></div>
                      <div>Valor Base/h: <span className="font-mono text-white/90">R$ {currentBreakdown.valorHora.toFixed(2)}</span></div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setShowConfirmClose(true)} className="rounded-none uppercase text-[10px] font-black tracking-widest">Cancelar</Button>
              <Button type="submit" disabled={isLoading} className="evo-button-primary rounded-none px-10">
                {isLoading ? 'Salvando...' : (existingCode ? 'Salvar Alterações na Receita Pessoa' : 'Gravar e Vincular')}
              </Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>

      <ConfirmCloseModal
        isOpen={showConfirmClose}
        onConfirm={() => {
          setShowConfirmClose(false);
          onClose();
        }}
        onCancel={() => setShowConfirmClose(false)}
      />
    </>
  );
}

// Rental Cost Sub-Modal (Fiel 100% às fórmulas do Excel oficial e tabela @CUSTOSLOC no SAP)
function RentalCostModal({ 
  isOpen, 
  onClose, 
  onSaved, 
  docEntry, 
  lineIndex, 
  existingCode,
  itemDescription,
  itemCode,
  initialUnitPrice,
  lineQuantity
}: { 
  isOpen: boolean, 
  onClose: () => void, 
  onSaved: (code: string, calculatedTotal: number, measurementData?: any) => void,
  docEntry?: number,
  lineIndex: number | null,
  existingCode?: string | number | null,
  itemDescription?: string,
  itemCode?: string,
  initialUnitPrice?: number,
  lineQuantity?: number
}) {
  const initialStartDate = new Date().toISOString().split('T')[0];
  const initialFinalDate = new Date().toISOString().split('T')[0];

  const [showConfirmClose, setShowConfirmClose] = useState(false);
  const isSavedRef = useRef(false);

  const [formData, setFormData] = useState({
    U_DtInicial: initialStartDate,
    U_DtFinal: initialFinalDate,
    U_Recurso: itemDescription || '',
    U_VlOnSite: Number(initialUnitPrice) || 0,
    percInTransit: 50,
    U_QtdDiariasInTransit: 0,
    U_Qtd_Dias: Number(lineQuantity) || 1
  });

  const [isLoading, setIsLoading] = useState(false);
  const [isFetchingExisting, setIsFetchingExisting] = useState(false);

  useEffect(() => {
    if (!isOpen) return;

    if (existingCode) {
      setIsFetchingExisting(true);
      sapService.getRentalCost(String(existingCode))
        .then((existing: any) => {
          if (existing) {
            const dtInit = (existing.U_DtInicial || existing.U_DataInicial) ? String(existing.U_DtInicial || existing.U_DataInicial).split('T')[0] : initialStartDate;
            const dtFin = (existing.U_DtFinal || existing.U_DataFinal) ? String(existing.U_DtFinal || existing.U_DataFinal).split('T')[0] : initialFinalDate;
            const vlOnSite = Number(existing.U_VlOnSite ?? existing.U_ValorBase) || Number(initialUnitPrice) || 0;
            const vlInTransit = Number(existing.U_InTransit ?? existing.U_VlInTransit) || 0;
            const perc = (vlOnSite > 0 && vlInTransit > 0) 
              ? Math.round((vlInTransit / vlOnSite) * 100) 
              : 50;

            const resourceName = (existing.U_Recurso && existing.U_Recurso !== existing.Code)
              ? existing.U_Recurso 
              : ((existing.Name && existing.Name !== existing.Code) ? existing.Name : (itemDescription || itemCode || ''));

            setFormData({
              U_DtInicial: dtInit,
              U_DtFinal: dtFin,
              U_Recurso: resourceName,
              U_VlOnSite: vlOnSite > 0 ? vlOnSite : (Number(initialUnitPrice) || 0),
              percInTransit: perc,
              U_QtdDiariasInTransit: Number(existing.U_QtdDiariasInTransit) || 0,
              U_Qtd_Dias: Number(existing.U_Qtd_Dias ?? existing.U_Quantidade ?? existing.U_Qtd) || Number(lineQuantity) || 1
            });
          }
        })
        .catch((err) => {
          console.error('Erro ao buscar custo de locação existente:', err);
          toast.error(`Não foi possível carregar os dados de locação #${existingCode}`);
        })
        .finally(() => {
          setIsFetchingExisting(false);
        });
    } else {
      setFormData({
        U_DtInicial: initialStartDate,
        U_DtFinal: initialFinalDate,
        U_Recurso: itemDescription || '',
        U_VlOnSite: Number(initialUnitPrice) || 0,
        percInTransit: 50,
        U_QtdDiariasInTransit: 0,
        U_Qtd_Dias: Number(lineQuantity) || 1
      });
    }
  }, [isOpen, existingCode, itemDescription, initialUnitPrice, lineQuantity]);

  // Breakdown 100% fiel às fórmulas do Excel oficial (Modelo de DI.xlsx):
  // - Diárias a bordo (J85): C85 - B85 + 1
  // - Valor In Transit (I85): Valor Base (H85) * (Percentual / 100)
  // - Diárias On Site (L85): Diárias a Bordo - Diárias In Transit
  // - Total In Transit: (Diárias In Transit * Valor In Transit) * Qtd
  // - Total On Site: (Diárias On Site * Valor Base) * Qtd
  // - Total Geral (P85): Total In Transit + Total On Site
  const currentBreakdown = calculateRentalCost({
    dataInicial: formData.U_DtInicial,
    dataFinal: formData.U_DtFinal,
    quantidade: formData.U_Qtd_Dias,
    recurso: formData.U_Recurso,
    valorOnSite: formData.U_VlOnSite,
    percInTransit: formData.percInTransit,
    diariasInTransit: formData.U_QtdDiariasInTransit
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    try {
      if (existingCode) {
        const cleanCode = String(existingCode).trim();
        const payload = {
          U_DtInicial: formData.U_DtInicial ? `${formData.U_DtInicial}T00:00:00Z` : null,
          U_DtFinal: formData.U_DtFinal ? `${formData.U_DtFinal}T00:00:00Z` : null,
          Name: formData.U_Recurso,
          U_VlOnSite: Number(formData.U_VlOnSite) || 0,
          U_InTransit: Number(currentBreakdown.valorInTransit) || 0,
          U_QtdDiariasBordo: Number(currentBreakdown.diariasABordo) || 0,
          U_QtdDiariasOnSite: Number(currentBreakdown.diariasOnSite) || 0,
          U_QtdDiariasInTransit: Number(formData.U_QtdDiariasInTransit) || 0,
          U_Qtd_Dias: Number(formData.U_Qtd_Dias) || 1,
          U_Total: Number(currentBreakdown.totalGeral) || 0
        };
        await sapService.updateRentalCost(cleanCode, payload);
        toast.success(`Receita Locação #${cleanCode} atualizada com sucesso no SAP!`);
        isSavedRef.current = true;
        onSaved(cleanCode, currentBreakdown.totalGeral, { ...payload, Code: cleanCode });
      } else {
        const newCode = await sapService.getNextRentalCostCode();
        const payload = {
          Code: newCode,
          Name: formData.U_Recurso || newCode,
          U_DtInicial: formData.U_DtInicial ? `${formData.U_DtInicial}T00:00:00Z` : null,
          U_DtFinal: formData.U_DtFinal ? `${formData.U_DtFinal}T00:00:00Z` : null,
          U_VlOnSite: Number(formData.U_VlOnSite) || 0,
          U_InTransit: Number(currentBreakdown.valorInTransit) || 0,
          U_QtdDiariasBordo: Number(currentBreakdown.diariasABordo) || 0,
          U_QtdDiariasOnSite: Number(currentBreakdown.diariasOnSite) || 0,
          U_QtdDiariasInTransit: Number(formData.U_QtdDiariasInTransit) || 0,
          U_Qtd_Dias: Number(formData.U_Qtd_Dias) || 1,
          U_Total: Number(currentBreakdown.totalGeral) || 0
        };
        await sapService.createRentalCost(payload);
        toast.success(`Receita Locação #${newCode} criada e vinculada com sucesso!`);
        isSavedRef.current = true;
        onSaved(newCode, currentBreakdown.totalGeral, { ...payload, Code: newCode });
      }
    } catch (error: any) {
      console.error('Falha ao salvar receita locação:', error.response?.data || error);
      const errorMsg = error.response?.data?.error?.message?.value || 'Erro ao salvar receita de locação.';
      toast.error(errorMsg);
    } finally {
      setIsLoading(false);
      isSavedRef.current = false;
    }
  };

  return (
    <>
      <Dialog 
        open={isOpen} 
      onOpenChange={(open) => {
        if (!open) {
          if (isSavedRef.current) {
            onClose();
          } else {
            setShowConfirmClose(true);
          }
        }
      }}
    >
      <DialogContent className="sm:max-w-4xl w-[95vw] max-h-[95vh] overflow-y-auto rounded-none border-evo-teal border-t-8 shadow-2xl">
        <DialogHeader>
          <div className="flex items-center justify-between gap-4">
            <DialogTitle className="uppercase tracking-tight font-black flex items-center gap-3">
              <span>{existingCode ? 'Editar Receita Locação' : 'Vincular Receita Locação'}</span>
              {existingCode && (
                <span className="text-[10px] font-mono font-bold bg-indigo-100 text-indigo-800 border border-indigo-400 px-2.5 py-0.5 tracking-normal">
                  @CUSTOSLOC Code #{existingCode}
                </span>
              )}
            </DialogTitle>
          </div>
          <DialogDescription className="text-[10px] uppercase tracking-widest text-slate-500 font-bold">
            {existingCode 
              ? `Registro vinculado pelo campo U_ItemLoc (#${existingCode}) na linha do documento (Fórmulas Oficiais Excel).`
              : 'Controle de receita de equipamentos e locação conforme fórmula do Excel e tabela @CUSTOSLOC.'}
          </DialogDescription>
        </DialogHeader>

        {isFetchingExisting ? (
          <div className="py-16 flex flex-col items-center justify-center gap-3 text-indigo-600">
            <RotateCw className="w-8 h-8 animate-spin" />
            <p className="text-xs font-black uppercase tracking-widest text-evo-dark">Carregando dados de @CUSTOSLOC (#{existingCode})...</p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-6 py-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-4">
              {/* Coluna Esquerda: Dados do Equipamento, Datas e Quantidade */}
              <div className="space-y-4">
                <div className="space-y-1.5">
                  <div className="flex justify-between items-center">
                    <Label className="text-[9px] font-black uppercase tracking-tight text-evo-dark/60">Equipamento / Recurso (F85)</Label>
                    <span className="text-[8px] font-bold text-evo-teal uppercase">Item Selecionado</span>
                  </div>
                  <Input 
                    value={formData.U_Recurso}
                    onChange={(e) => setFormData({ ...formData, U_Recurso: e.target.value })}
                    className="rounded-none h-10 border-evo-bg font-bold bg-slate-50"
                    placeholder="Descrição do Recurso / Equipamento"
                    required
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label className="text-[9px] font-black uppercase tracking-tight text-evo-dark/60">Data Inicial (B85)</Label>
                    <Input 
                      type="date" 
                      value={formData.U_DtInicial} 
                      onChange={e => setFormData({...formData, U_DtInicial: e.target.value})} 
                      className="rounded-none h-10 border-evo-bg font-bold" 
                      required
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-[9px] font-black uppercase tracking-tight text-evo-dark/60">Data Final (C85)</Label>
                    <Input 
                      type="date" 
                      value={formData.U_DtFinal} 
                      onChange={e => setFormData({...formData, U_DtFinal: e.target.value})} 
                      className="rounded-none h-10 border-evo-bg font-bold" 
                      required
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4 items-end">
                  <div className="space-y-1.5">
                    <Label className="text-[9px] font-black uppercase tracking-tight text-evo-dark/60">Qtd Equipamentos (D85)</Label>
                    <Input 
                      type="number"
                      min="1"
                      value={formData.U_Qtd_Dias} 
                      onChange={e => setFormData({...formData, U_Qtd_Dias: Math.max(1, parseInt(e.target.value) || 1)})} 
                      className="rounded-none h-10 border-evo-bg font-bold text-center" 
                      required
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label className="text-[9px] font-black uppercase tracking-tight text-evo-dark/60">Diárias a Bordo (J85)</Label>
                    <div className="h-10 px-3 bg-slate-100 border border-slate-200 flex items-center justify-between font-mono font-bold text-xs text-slate-800">
                      <span>{currentBreakdown.diariasABordo} dia(s)</span>
                      <span className="text-[8px] text-slate-400 font-sans">Final - Início + 1</span>
                    </div>
                  </div>
                </div>

                <div className="p-3 bg-blue-50 border border-blue-200 rounded-none space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-black uppercase tracking-tight text-blue-900">Diárias On Site vs In Transit</span>
                    <span className="text-[8px] font-bold text-blue-700 font-mono">Total a Bordo: {currentBreakdown.diariasABordo}</span>
                  </div>
                  <div className="grid grid-cols-2 gap-3 items-end">
                    <div className="space-y-1">
                      <Label className="text-[9px] font-black uppercase tracking-tight text-blue-900">Diárias In Transit (N85)</Label>
                      <Input 
                        type="number"
                        min="0"
                        max={currentBreakdown.diariasABordo}
                        value={formData.U_QtdDiariasInTransit} 
                        onChange={e => setFormData({...formData, U_QtdDiariasInTransit: Math.max(0, parseInt(e.target.value) || 0)})} 
                        className="rounded-none h-9 border-blue-300 bg-white font-bold text-center" 
                        placeholder="0"
                      />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-[9px] font-black uppercase tracking-tight text-blue-900">Diárias On Site (L85)</Label>
                      <div className="h-9 px-3 bg-white border border-blue-300 flex items-center justify-center font-mono font-bold text-xs text-blue-950">
                        {currentBreakdown.diariasOnSite} dia(s)
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Coluna Direita: Valores, Percentual e Detalhamento Oficial do Excel */}
              <div className="space-y-4">
                <div className="space-y-1.5">
                  <div className="flex justify-between items-center">
                    <Label className="text-[9px] font-black uppercase tracking-tight text-evo-dark/60">Valor Base / On Site (R$) (H85)</Label>
                    <span className="text-[8px] font-bold text-evo-teal uppercase">Lista de Preço 1</span>
                  </div>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-bold text-evo-dark/40">R$</span>
                    <Input 
                      type="number" 
                      step="0.01" 
                      value={formData.U_VlOnSite} 
                      onChange={e => setFormData({...formData, U_VlOnSite: parseFloat(e.target.value) || 0})} 
                      className="rounded-none h-10 border-evo-bg font-bold pl-9 text-base" 
                    />
                  </div>
                </div>

                {/* Percentual In Transit (% informado pelo usuário - Excel I82 / I85) */}
                <div className="p-3 bg-indigo-50 border border-indigo-200 rounded-none space-y-2">
                  <div className="flex items-center justify-between">
                    <Label className="text-[10px] font-black uppercase tracking-tight text-indigo-950">Percentual In Transit (%) (I82)</Label>
                    <span className="text-[9px] font-mono font-bold text-indigo-700">
                      {formData.percInTransit}% da diária
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-3 items-end">
                    <div className="space-y-1">
                      <div className="flex items-center gap-1">
                        {[40, 50].map((pct) => (
                          <button
                            key={pct}
                            type="button"
                            onClick={() => setFormData({...formData, percInTransit: pct})}
                            className={`flex-1 h-9 text-xs font-black uppercase transition-all border ${
                              formData.percInTransit === pct 
                                ? 'bg-indigo-600 text-white border-indigo-600 shadow-sm' 
                                : 'bg-white text-evo-dark border-evo-bg hover:bg-indigo-50'
                            }`}
                          >
                            {pct}%
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="space-y-1">
                      <Input 
                        type="number"
                        min="0"
                        max="100"
                        step="1"
                        value={formData.percInTransit} 
                        onChange={e => setFormData({...formData, percInTransit: Math.min(100, Math.max(0, parseFloat(e.target.value) || 0))})} 
                        className="rounded-none h-9 border-indigo-300 bg-white font-bold text-center" 
                        placeholder="Outro %"
                      />
                    </div>
                  </div>

                  <div className="flex justify-between items-center text-[10px] font-bold text-indigo-900 bg-indigo-100/60 px-2.5 py-1 border-l-2 border-indigo-500">
                    <span>Valor In Transit (I85):</span>
                    <span className="font-mono font-black">
                      R$ {currentBreakdown.valorInTransit.toFixed(2)} (R$ {formData.U_VlOnSite.toFixed(2)} × {formData.percInTransit}%)
                    </span>
                  </div>
                </div>

                {/* Detalhamento dos Cálculos Fiel ao Excel */}
                <div className="p-4 bg-evo-dark text-white rounded-none space-y-2.5 border-l-4 border-indigo-400">
                  <div className="flex justify-between items-center text-[10px] uppercase text-white/60 font-semibold border-b border-white/10 pb-1.5">
                    <span>Fórmulas Oficiais Excel (Modelo de DI)</span>
                    <span>Cálculo</span>
                  </div>

                  <div className="space-y-1.5 text-[10px]">
                    <div className="flex justify-between text-white/80">
                      <span>Subtotal In Transit ({formData.U_QtdDiariasInTransit} d × R$ {currentBreakdown.valorInTransit.toFixed(2)} × {formData.U_Qtd_Dias} un):</span>
                      <span className="font-mono font-bold text-indigo-300">R$ {currentBreakdown.totalInTransit.toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between text-white/80">
                      <span>Subtotal On Site ({currentBreakdown.diariasOnSite} d × R$ {formData.U_VlOnSite.toFixed(2)} × {formData.U_Qtd_Dias} un):</span>
                      <span className="font-mono font-bold text-teal-300">R$ {currentBreakdown.totalOnSite.toFixed(2)}</span>
                    </div>
                  </div>

                  <div className="pt-2 border-t border-white/10 flex justify-between items-center">
                    <div>
                      <p className="text-[9px] font-black uppercase tracking-[0.2em] text-white/50">Total Previsto da Locação (P85)</p>
                      <h3 className="text-2xl font-black tracking-tighter text-indigo-400">
                        R$ {currentBreakdown.totalGeral.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                      </h3>
                    </div>
                    <div className="text-right text-[9px] text-white/60">
                      <div>Diárias On Site: <span className="font-mono font-bold text-white">{currentBreakdown.diariasOnSite}</span></div>
                      <div>Diárias In Transit: <span className="font-mono font-bold text-white">{formData.U_QtdDiariasInTransit}</span></div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setShowConfirmClose(true)} className="rounded-none uppercase text-[10px] font-black tracking-widest">Cancelar</Button>
              <Button type="submit" disabled={isLoading} className="evo-button-primary rounded-none px-10">
                {isLoading ? 'Salvando...' : (existingCode ? 'Salvar Alterações na Receita Locação' : 'Gravar e Vincular')}
              </Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>

      <ConfirmCloseModal
        isOpen={showConfirmClose}
        onConfirm={() => {
          setShowConfirmClose(false);
          onClose();
        }}
        onCancel={() => setShowConfirmClose(false)}
      />
    </>
  );
}

function CalibrationView() {
  const [calibrations, setCalibrations] = useState<any[]>([]);
  const [selectedCalibration, setSelectedCalibration] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [showConfirmClose, setShowConfirmClose] = useState(false);
  const isSavedRef = useRef(false);
  
  const [formData, setFormData] = useState<any>({
    U_Item: '',
    U_Forn: '',
    U_Verificador: '',
    U_Fabricante: '',
    U_Modelo: '',
    U_CCusto: '',
    QLT_CAL_DETCollection: [{
      U_DtCalib: new Date().toISOString().split('T')[0],
      U_DtVenc: '',
      U_Certificado: '',
      U_Lab: '',
      U_StatusCal: 'Aprovado',
      U_MaiorErro: '',
      U_ErroEnc: '',
      U_ErroAdm: '',
      U_MaiorIncer: ''
    }]
  });

  useEffect(() => {
    fetchCalibrations();
  }, []);

  const fetchCalibrations = async () => {
    setIsLoading(true);
    try {
      const calib = await sapService.getCalibrationRecords();
      setCalibrations(calib || []);
    } catch (error) {
      toast.error('Erro ao carregar registros de calibração.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleSelectCalibration = async (docEntry: number) => {
    try {
      const details = await sapService.getCalibrationDetail(docEntry);
      setSelectedCalibration(details);
    } catch (error) {
      toast.error('Erro ao carregar detalhes da calibração.');
    }
  };

  const handleOpenNew = () => {
    setFormData({
      U_Item: '',
      U_Forn: '',
      U_Verificador: '',
      U_Fabricante: '',
      U_Modelo: '',
      U_CCusto: '',
      QLT_CAL_DETCollection: [{
        U_DtCalib: new Date().toISOString().split('T')[0],
        U_DtVenc: '',
        U_Certificado: '',
        U_Lab: '',
        U_StatusCal: 'Aprovado',
        U_MaiorErro: '',
        U_ErroEnc: '',
        U_ErroAdm: '',
        U_MaiorIncer: ''
      }]
    });
    setIsModalOpen(true);
  };

  const handleOpenEdit = () => {
    if (!selectedCalibration) return;
    setFormData({
      ...selectedCalibration,
      QLT_CAL_DETCollection: selectedCalibration.QLT_CAL_DETCollection || [{
        U_DtCalib: new Date().toISOString().split('T')[0],
        U_DtVenc: '',
        U_Certificado: '',
        U_Lab: '',
        U_StatusCal: 'Aprovado'
      }]
    });
    setIsModalOpen(true);
  };

  const handleSave = async () => {
    setIsSaving(true);
    isSavedRef.current = true;
    try {
      if (formData.DocEntry) {
        await sapService.updateCalibrationRecord(formData.DocEntry, formData);
        toast.success('Calibração atualizada com sucesso!');
      } else {
        await sapService.createCalibrationRecord(formData);
        toast.success('Calibração criada com sucesso!');
      }
      setIsModalOpen(false);
      fetchCalibrations();
      if (formData.DocEntry) {
        handleSelectCalibration(formData.DocEntry);
      }
    } catch (error) {
      toast.error('Erro ao salvar calibração.');
    } finally {
      setIsSaving(false);
      isSavedRef.current = false;
    }
  };

  const handleDelete = async () => {
    if (!selectedCalibration) return;
    try {
      await sapService.deleteCalibrationRecord(selectedCalibration.DocEntry);
      toast.success('Registro excluído com sucesso!');
      setSelectedCalibration(null);
      fetchCalibrations();
    } catch (error) {
      toast.error('Erro ao excluir registro.');
    }
  };

  const addLine = () => {
    setFormData({
      ...formData,
      QLT_CAL_DETCollection: [
        ...formData.QLT_CAL_DETCollection,
        {
          U_DtCalib: new Date().toISOString().split('T')[0],
          U_DtVenc: '',
          U_Certificado: '',
          U_Lab: '',
          U_StatusCal: 'Aprovado'
        }
      ]
    });
  };

  const updateLine = (index: number, field: string, value: any) => {
    const newLines = [...formData.QLT_CAL_DETCollection];
    newLines[index] = { ...newLines[index], [field]: value };
    setFormData({ ...formData, QLT_CAL_DETCollection: newLines });
  };

  return (
    <motion.div 
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-10"
    >
      <div className="flex justify-between items-end">
        <div>
          <h1 className="text-3xl font-bold tracking-tighter text-evo-dark uppercase">Controle de Calibração</h1>
          <div className="h-1 w-12 bg-evo-teal rounded-full my-2" />
          <p className="text-xs font-bold uppercase tracking-widest text-evo-dark/40">Gestão de certificados e validade de instrumentos (QLT_CALIB)</p>
        </div>
        <div className="flex gap-4">
          <Button onClick={handleOpenNew} className="rounded-none bg-evo-dark hover:bg-evo-dark/90 text-white text-[10px] font-black uppercase tracking-widest">
            <Plus className="w-4 h-4 mr-2" /> Novo Registro
          </Button>
          <Button onClick={fetchCalibrations} variant="outline" size="sm" className="rounded-none border-evo-dark text-[10px] font-black uppercase tracking-widest">
            Atualizar Lista
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
        {/* List Card */}
        <Card className="evo-card border-none overflow-hidden col-span-1 h-fit">
          <CardHeader className="bg-evo-dark px-8 py-4">
            <CardTitle className="text-[10px] font-black uppercase tracking-[0.4em] text-white/50">Instrumentos / Equipamentos</CardTitle>
          </CardHeader>
          <div className="max-h-[600px] overflow-y-auto">
            <Table>
              <TableHeader className="bg-evo-bg/50 sticky top-0 z-10">
                <TableRow className="border-evo-bg">
                  <TableHead className="text-[9px] font-black uppercase tracking-widest px-6">Nº Doc</TableHead>
                  <TableHead className="text-[9px] font-black uppercase tracking-widest px-6">Equipamento</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading ? (
                  <TableRow><TableCell colSpan={2} className="text-center py-10 opacity-30 animate-pulse">Carregando...</TableCell></TableRow>
                ) : calibrations.length === 0 ? (
                  <TableRow><TableCell colSpan={2} className="text-center py-10 text-[9px] font-black uppercase tracking-widest opacity-20">Vazio</TableCell></TableRow>
                ) : calibrations.map((cal) => (
                  <TableRow 
                    key={cal.DocEntry} 
                    className={`border-evo-bg cursor-pointer transition-colors ${selectedCalibration?.DocEntry === cal.DocEntry ? 'bg-evo-teal/10' : 'hover:bg-evo-teal/5'}`}
                    onClick={() => handleSelectCalibration(cal.DocEntry)}
                  >
                    <TableCell className="px-6 py-4 text-[10px] font-black text-evo-dark opacity-40">#{cal.DocNum || cal.DocEntry}</TableCell>
                    <TableCell className="px-6 py-4">
                      <div className="flex flex-col">
                        <span className="text-[10px] font-black uppercase tracking-tight text-evo-dark">{cal.U_DescEqui || cal.U_ItemName || cal.U_Item || 'N/A'}</span>
                        <span className="text-[8px] font-bold text-evo-teal tracking-widest uppercase">{cal.U_Fabricante} - {cal.U_Modelo || '-'}</span>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </Card>

        {/* Detail Card */}
        <Card className="evo-card border-none overflow-hidden lg:col-span-2 min-h-[600px]">
          {selectedCalibration ? (
            <div className="flex flex-col h-full">
              <div className="bg-evo-dark p-8 text-white">
                <div className="flex justify-between items-start">
                  <div>
                    <Badge className="rounded-none bg-evo-teal text-evo-dark text-[9px] font-black uppercase tracking-[0.2em] mb-2 px-3 py-1">
                      Calibração #{selectedCalibration.DocNum || selectedCalibration.DocEntry}
                    </Badge>
                    <div className="flex items-center gap-3">
                      <h2 className="text-2xl font-black tracking-tighter uppercase">{selectedCalibration.U_ItemName || selectedCalibration.U_Item}</h2>
                      <div className="flex gap-2">
                        <Button onClick={handleOpenEdit} size="icon" className="w-8 h-8 rounded-none bg-white/10 hover:bg-white/20 text-white">
                          <Edit className="w-4 h-4" />
                        </Button>
                        <Button onClick={handleDelete} size="icon" className="w-8 h-8 rounded-none bg-red-500/20 hover:bg-red-500/40 text-red-400">
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>
                    <p className="text-[10px] font-bold text-white/40 uppercase tracking-widest">{selectedCalibration.U_Fabricante || 'N/A'} - {selectedCalibration.U_Modelo || '-'}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-[10px] font-black uppercase tracking-widest text-white/30">Nº Documento</p>
                    <p className="text-xl font-black text-white">{selectedCalibration.DocNum || selectedCalibration.DocEntry}</p>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-x-12 gap-y-6 mt-8 pt-8 border-t border-white/5">
                  <div>
                    <p className="text-[9px] font-black uppercase tracking-widest text-white/30 mb-1">Fornecedor</p>
                    <p className="text-[10px] font-bold uppercase truncate">{selectedCalibration.U_DesForn || '-'}</p>
                    <p className="text-[9px] text-evo-teal font-black">{selectedCalibration.U_Forn}</p>
                  </div>
                  <div>
                    <p className="text-[9px] font-black uppercase tracking-widest text-white/30 mb-1">Item / Equipamento</p>
                    <p className="text-[10px] font-bold uppercase">{selectedCalibration.U_Item || '-'}</p>
                  </div>
                  <div>
                    <p className="text-[9px] font-black uppercase tracking-widest text-white/30 mb-1">Verificador</p>
                    <p className="text-[10px] font-bold uppercase">{selectedCalibration.U_DescVerificador || '-'}</p>
                    <p className="text-[9px] text-evo-teal font-black">Cód: {selectedCalibration.U_Verificador}</p>
                  </div>
                </div>
              </div>

              <div className="flex-1 p-8">
                <div className="flex items-center gap-4 mb-6">
                  <div className="h-0.5 flex-1 bg-evo-bg" />
                  <span className="text-[9px] font-black uppercase tracking-[0.3em] text-evo-dark/30">Histórico de Certificados</span>
                  <div className="h-0.5 flex-1 bg-evo-bg" />
                </div>

                <div className="overflow-x-auto border border-evo-bg">
                  <Table>
                    <TableHeader className="bg-evo-bg/50">
                      <TableRow className="hover:bg-transparent border-evo-bg">
                        <TableHead className="text-[9px] font-black uppercase tracking-widest px-4 whitespace-nowrap">Data Calib.</TableHead>
                        <TableHead className="text-[9px] font-black uppercase tracking-widest px-4 whitespace-nowrap">Vencimento</TableHead>
                        <TableHead className="text-[9px] font-black uppercase tracking-widest px-4 whitespace-nowrap">Certificado</TableHead>
                        <TableHead className="text-[9px] font-black uppercase tracking-widest px-4 whitespace-nowrap">Laboratório</TableHead>
                        <TableHead className="text-[9px] font-black uppercase tracking-widest px-4 whitespace-nowrap">Resultado</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {(!selectedCalibration.QLT_CAL_DETCollection || selectedCalibration.QLT_CAL_DETCollection.length === 0) ? (
                        <TableRow><TableCell colSpan={5} className="text-center py-20 text-[10px] font-black uppercase tracking-widest opacity-20">Nenhum certificado detalhado</TableCell></TableRow>
                      ) : selectedCalibration.QLT_CAL_DETCollection.map((line: any, idx: number) => (
                        <TableRow key={idx} className="border-evo-bg">
                          <TableCell className="px-4 py-3 text-[10px] font-bold">{line.U_DtCalib ? new Date(line.U_DtCalib).toLocaleDateString('pt-BR') : '-'}</TableCell>
                          <TableCell className="px-4 py-3 text-[10px] font-bold text-evo-dark/60">{line.U_DtVenc ? new Date(line.U_DtVenc).toLocaleDateString('pt-BR') : '-'}</TableCell>
                          <TableCell className="px-4 py-3 text-[10px] font-black uppercase text-evo-teal">{line.U_Certificado}</TableCell>
                          <TableCell className="px-4 py-3 text-[9px] font-bold uppercase text-evo-dark/40">{line.U_Lab}</TableCell>
                          <TableCell className="px-4 py-3">
                            <Badge className={`rounded-none text-[8px] font-black uppercase tracking-widest ${line.U_StatusCal?.toLowerCase().includes('ok') || line.U_StatusCal?.toLowerCase().includes('aprovado') ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                              {line.U_StatusCal || 'N/A'}
                            </Badge>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>

                <div className="grid grid-cols-4 gap-4 mt-8">
                  <div className="bg-evo-bg p-4 flex flex-col items-center justify-center border-l-2 border-evo-teal">
                    <p className="text-[8px] font-black uppercase tracking-widest text-evo-dark/40 mb-1">Maior Erro</p>
                    <p className="text-sm font-black text-evo-dark">{selectedCalibration.QLT_CAL_DETCollection?.[0]?.U_MaiorErro || '-'}</p>
                  </div>
                  <div className="bg-evo-bg p-4 flex flex-col items-center justify-center border-l-2 border-evo-teal">
                    <p className="text-[8px] font-black uppercase tracking-widest text-evo-dark/40 mb-1">M. Incerteza</p>
                    <p className="text-sm font-black text-evo-dark">{selectedCalibration.QLT_CAL_DETCollection?.[0]?.U_MaiorIncer || '-'}</p>
                  </div>
                  <div className="bg-evo-bg p-4 flex flex-col items-center justify-center border-l-2 border-evo-teal">
                    <p className="text-[8px] font-black uppercase tracking-widest text-evo-dark/40 mb-1">Erro Encont.</p>
                    <p className="text-sm font-black text-evo-dark">{selectedCalibration.QLT_CAL_DETCollection?.[0]?.U_ErroEnc || '-'}</p>
                  </div>
                  <div className="bg-evo-bg p-4 flex flex-col items-center justify-center border-l-2 border-red-500">
                    <p className="text-[8px] font-black uppercase tracking-widest text-red-500/40 mb-1">Erro Admiss.</p>
                    <p className="text-sm font-black text-red-600">{selectedCalibration.QLT_CAL_DETCollection?.[0]?.U_ErroAdm || '-'}</p>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="h-full flex flex-col items-center justify-center text-center p-20 space-y-4">
              <div className="bg-evo-bg p-6 rounded-full">
                <FileText className="w-12 h-12 text-evo-dark/10" />
              </div>
              <div className="space-y-1">
                <p className="text-[10px] font-black uppercase tracking-[0.4em] text-evo-dark/20">Dashboard de Calibração</p>
                <p className="text-xs font-bold text-evo-dark/40 uppercase tracking-widest">Selecione um instrumento na lista lateral para ver os detalhes e certificados.</p>
              </div>
            </div>
          )}
        </Card>
      </div>

      {/* CRUD Modal */}
      <Dialog 
        open={isModalOpen} 
        onOpenChange={(open) => {
          if (!open) {
            if (isSavedRef.current) {
              setIsModalOpen(false);
            } else {
              setShowConfirmClose(true);
            }
          } else {
            setIsModalOpen(true);
          }
        }}
      >
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto rounded-none border-evo-dark">
          <DialogHeader>
            <DialogTitle className="text-xl font-black uppercase tracking-tight">
              {formData.DocEntry ? 'Editar Calibração' : 'Nova Calibração'}
            </DialogTitle>
            <DialogDescription className="text-[10px] font-bold uppercase tracking-widest text-evo-dark/40">
              Preencha os dados do instrumento e do certificado de calibração.
            </DialogDescription>
          </DialogHeader>

          <div className="grid grid-cols-2 gap-6 py-6">
            <div className="space-y-4">
              <h3 className="text-[10px] font-black uppercase tracking-[0.2em] text-evo-teal border-b border-evo-bg pb-2">Informações do Instrumento</h3>
              
              <div className="space-y-1">
                <Label className="text-[9px] font-black uppercase tracking-widest opacity-50">Código do Item (U_Item)</Label>
                <Input 
                  value={formData.U_Item} 
                  onChange={(e) => setFormData({...formData, U_Item: e.target.value})}
                  className="rounded-none border-evo-bg focus:border-evo-teal transition-colors text-xs font-bold"
                  placeholder="Ex: I000392"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <Label className="text-[9px] font-black uppercase tracking-widest opacity-50">Fabricante</Label>
                  <Input 
                    value={formData.U_Fabricante} 
                    onChange={(e) => setFormData({...formData, U_Fabricante: e.target.value})}
                    className="rounded-none border-evo-bg text-xs font-bold"
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-[9px] font-black uppercase tracking-widest opacity-50">Modelo</Label>
                  <Input 
                    value={formData.U_Modelo} 
                    onChange={(e) => setFormData({...formData, U_Modelo: e.target.value})}
                    className="rounded-none border-evo-bg text-xs font-bold"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <Label className="text-[9px] font-black uppercase tracking-widest opacity-50">Centro de Custo (U_CCusto)</Label>
                <Input 
                  value={formData.U_CCusto} 
                  onChange={(e) => setFormData({...formData, U_CCusto: e.target.value})}
                  className="rounded-none border-evo-bg text-xs font-bold"
                />
              </div>
            </div>

            <div className="space-y-4">
              <h3 className="text-[10px] font-black uppercase tracking-[0.2em] text-evo-teal border-b border-evo-bg pb-2">Identificação Adicional</h3>
              
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <Label className="text-[9px] font-black uppercase tracking-widest opacity-50">Cód Fornecedor (U_Forn)</Label>
                  <Input 
                    value={formData.U_Forn} 
                    onChange={(e) => setFormData({...formData, U_Forn: e.target.value})}
                    className="rounded-none border-evo-bg text-xs font-bold"
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-[9px] font-black uppercase tracking-widest opacity-50">Cód Verificador (U_Verificador)</Label>
                  <Input 
                    value={formData.U_Verificador} 
                    onChange={(e) => setFormData({...formData, U_Verificador: e.target.value})}
                    className="rounded-none border-evo-bg text-xs font-bold"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <Label className="text-[9px] font-black uppercase tracking-widest opacity-50">Nome Fornecedor (U_DesForn)</Label>
                <Input 
                  value={formData.U_DesForn} 
                  onChange={(e) => setFormData({...formData, U_DesForn: e.target.value})}
                  className="rounded-none border-evo-bg text-xs font-bold opacity-70"
                  disabled
                  placeholder="Preenchido via OData futuramente"
                />
              </div>
            </div>
          </div>

          <div className="space-y-4">
            <div className="flex justify-between items-center border-b border-evo-bg pb-2">
              <h3 className="text-[10px] font-black uppercase tracking-[0.2em] text-evo-teal">Detalhamento da Calibração (Certificado)</h3>
              <Button onClick={addLine} variant="ghost" size="sm" className="h-6 px-3 text-[8px] font-black uppercase tracking-widest hover:bg-evo-teal/10 text-evo-teal">
                + Adicionar Certificado
              </Button>
            </div>

            {formData.QLT_CAL_DETCollection.map((line: any, idx: number) => (
              <div key={idx} className="bg-evo-bg/30 p-4 space-y-4 border border-evo-bg">
                <div className="grid grid-cols-3 gap-4">
                  <div className="space-y-1">
                    <Label className="text-[9px] font-black uppercase tracking-widest opacity-50">Data Calibração</Label>
                    <Input 
                      type="date"
                      value={line.U_DtCalib} 
                      onChange={(e) => updateLine(idx, 'U_DtCalib', e.target.value)}
                      className="rounded-none border-evo-bg text-xs font-bold"
                    />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-[9px] font-black uppercase tracking-widest opacity-50">Vencimento</Label>
                    <Input 
                      type="date"
                      value={line.U_DtVenc} 
                      onChange={(e) => updateLine(idx, 'U_DtVenc', e.target.value)}
                      className="rounded-none border-evo-bg text-xs font-bold"
                    />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-[9px] font-black uppercase tracking-widest opacity-50">Status</Label>
                    <Select value={line.U_StatusCal} onValueChange={(val) => updateLine(idx, 'U_StatusCal', val)}>
                      <SelectTrigger className="rounded-none border-evo-bg text-xs font-bold h-9">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent className="rounded-none">
                        <SelectItem value="Aprovado">Aprovado</SelectItem>
                        <SelectItem value="Reprovado">Reprovado</SelectItem>
                        <SelectItem value="Restrito">Restrito</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <Label className="text-[9px] font-black uppercase tracking-widest opacity-50">Certificado</Label>
                    <Input 
                      value={line.U_Certificado} 
                      onChange={(e) => updateLine(idx, 'U_Certificado', e.target.value)}
                      className="rounded-none border-evo-bg text-xs font-bold"
                    />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-[9px] font-black uppercase tracking-widest opacity-50">Laboratório</Label>
                    <Input 
                      value={line.U_Lab} 
                      onChange={(e) => updateLine(idx, 'U_Lab', e.target.value)}
                      className="rounded-none border-evo-bg text-xs font-bold"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-4 gap-4">
                  <div className="space-y-1">
                    <Label className="text-[9px] font-black uppercase tracking-widest opacity-50">Maior Erro</Label>
                    <Input 
                      value={line.U_MaiorErro} 
                      onChange={(e) => updateLine(idx, 'U_MaiorErro', e.target.value)}
                      className="rounded-none border-evo-bg text-xs font-bold"
                    />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-[9px] font-black uppercase tracking-widest opacity-50">Erro Enc</Label>
                    <Input 
                      value={line.U_ErroEnc} 
                      onChange={(e) => updateLine(idx, 'U_ErroEnc', e.target.value)}
                      className="rounded-none border-evo-bg text-xs font-bold"
                    />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-[9px] font-black uppercase tracking-widest opacity-50">Erro Adm</Label>
                    <Input 
                      value={line.U_ErroAdm} 
                      onChange={(e) => updateLine(idx, 'U_ErroAdm', e.target.value)}
                      className="rounded-none border-evo-bg text-xs font-bold"
                    />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-[9px] font-black uppercase tracking-widest opacity-50">M. Incerteza</Label>
                    <Input 
                      value={line.U_MaiorIncer} 
                      onChange={(e) => updateLine(idx, 'U_MaiorIncer', e.target.value)}
                      className="rounded-none border-evo-bg text-xs font-bold"
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>

          <DialogFooter className="mt-8 gap-4">
            <Button onClick={() => setShowConfirmClose(true)} variant="outline" className="rounded-none border-evo-dark text-[10px] font-black uppercase tracking-widest">
              Cancelar
            </Button>
            <Button onClick={handleSave} disabled={isSaving} className="rounded-none bg-evo-teal hover:bg-evo-teal/90 text-evo-dark text-[10px] font-black uppercase tracking-widest">
              {isSaving ? 'Salvando...' : (formData.DocEntry ? 'Atualizar Registro' : 'Criar Registro')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ConfirmCloseModal
        isOpen={showConfirmClose}
        onConfirm={() => {
          setShowConfirmClose(false);
          setIsModalOpen(false);
        }}
        onCancel={() => setShowConfirmClose(false)}
      />
    </motion.div>
  );
}
