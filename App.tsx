/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo } from 'react';
import { 
  LayoutDashboard, 
  Monitor, 
  Coffee, 
  Package, 
  LogOut, 
  Play, 
  Square, 
  Plus, 
  Minus, 
  Download,
  Search,
  AlertCircle,
  CheckCircle2,
  Clock,
  TrendingUp,
  Users,
  Settings as SettingsIcon,
  Trash2,
  Edit2,
  Shield,
  Key
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  LineChart, 
  Line, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  BarChart,
  Bar
} from 'recharts';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { format, differenceInMinutes } from 'date-fns';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

// --- Utils ---
function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

// --- Types ---
type View = 'dashboard' | 'devices' | 'buffet' | 'inventory' | 'customers' | 'settings' | 'users';

interface User {
  id: number;
  username: string;
  role: string;
}

interface Device {
  id: number;
  name: string;
  type: string;
  status: 'available' | 'occupied' | 'maintenance';
  session_id: number | null;
  start_time: string | null;
  customer_name: string | null;
}

interface Customer {
  id: number;
  name: string;
  phone: string;
  points: number;
  total_spent: number;
  tier: 'Bronze' | 'Silver' | 'Gold';
  created_at: string;
}

interface InventoryItem {
  id: number;
  name: string;
  price: number;
  stock: number;
  category: string;
}

interface SessionItem {
  id: number;
  name: string;
  quantity: number;
  price_at_time: number;
}

// --- Components ---

const Login = ({ onLogin }: { onLogin: (user: User) => void }) => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password }),
      });
      if (res.ok) {
        const user = await res.json();
        onLogin(user);
      } else {
        setError('Invalid username or password');
      }
    } catch (err) {
      setError('Connection error');
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#0a0a0a] p-4">
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-md bg-[#151619] border border-white/10 rounded-2xl p-8 shadow-2xl"
      >
        <div className="flex flex-col items-center mb-8">
          <div className="w-16 h-16 bg-emerald-500/20 rounded-2xl flex items-center justify-center mb-4">
            <Monitor className="text-emerald-500 w-8 h-8" />
          </div>
          <h1 className="text-2xl font-bold text-white">Gaming Center</h1>
          <p className="text-white/50 text-sm">Ultimate Edition Manager</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <label className="block text-xs font-semibold text-white/50 uppercase tracking-wider mb-2">Username</label>
            <input 
              type="text" 
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="w-full bg-black/40 border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-emerald-500 transition-colors"
              placeholder="Enter username"
              required
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-white/50 uppercase tracking-wider mb-2">Password</label>
            <input 
              type="password" 
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full bg-black/40 border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-emerald-500 transition-colors"
              placeholder="••••••••"
              required
            />
          </div>
          {error && (
            <div className="flex items-center gap-2 text-red-400 text-sm bg-red-400/10 p-3 rounded-lg">
              <AlertCircle size={16} />
              {error}
            </div>
          )}
          <button 
            type="submit"
            className="w-full bg-emerald-500 hover:bg-emerald-600 text-white font-bold py-3 rounded-xl transition-all shadow-lg shadow-emerald-500/20"
          >
            Sign In
          </button>

          <div className="relative py-2">
            <div className="absolute inset-0 flex items-center"><div className="w-full border-t border-white/5"></div></div>
            <div className="relative flex justify-center text-[10px] uppercase tracking-widest"><span className="bg-[#151619] px-2 text-white/20">Or</span></div>
          </div>

          <button 
            type="button"
            onClick={() => onLogin({ id: 1, username: 'admin', role: 'admin' })}
            className="w-full bg-white/5 hover:bg-white/10 text-white/50 font-medium py-3 rounded-xl border border-white/10 transition-all text-xs"
          >
            Demo Access (Bypass Login)
          </button>
        </form>
      </motion.div>
    </div>
  );
};

const Sidebar = ({ currentView, setView, onLogout, user }: { currentView: View, setView: (v: View) => void, onLogout: () => void, user: User }) => {
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);

  useEffect(() => {
    const handler = (e: any) => {
      e.preventDefault();
      setDeferredPrompt(e);
    };
    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  const handleInstall = async () => {
    if (deferredPrompt) {
      deferredPrompt.prompt();
      const { outcome } = await deferredPrompt.userChoice;
      if (outcome === 'accepted') {
        setDeferredPrompt(null);
      }
    }
  };

  const menuItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'devices', label: 'Devices', icon: Monitor },
    { id: 'buffet', label: 'Buffet POS', icon: Coffee },
    { id: 'inventory', label: 'Inventory', icon: Package },
    { id: 'customers', label: 'Loyalty Program', icon: Users },
    { id: 'users', label: 'User Accounts', icon: Shield, adminOnly: true },
    { id: 'settings', label: 'Settings', icon: SettingsIcon, adminOnly: true },
  ];

  const filteredItems = menuItems.filter(item => !item.adminOnly || user.role === 'admin');

  return (
    <div className="w-64 bg-[#151619] border-r border-white/10 flex flex-col h-screen sticky top-0">
      <div className="p-6 flex items-center gap-3">
        <div className="w-10 h-10 bg-emerald-500 rounded-xl flex items-center justify-center">
          <Monitor className="text-white w-6 h-6" />
        </div>
        <div>
          <span className="font-bold text-white tracking-tight block">G-CENTER</span>
          <span className="text-[9px] text-emerald-500 font-bold uppercase tracking-widest">Desktop Ready</span>
        </div>
      </div>

      <nav className="flex-1 px-4 space-y-2 mt-4">
        {filteredItems.map((item) => (
          <button
            key={item.id}
            onClick={() => setView(item.id as View)}
            className={cn(
              "w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all group",
              currentView === item.id 
                ? "bg-emerald-500 text-white shadow-lg shadow-emerald-500/20" 
                : "text-white/50 hover:bg-white/5 hover:text-white"
            )}
          >
            <item.icon size={20} />
            <span className="font-medium">{item.label}</span>
          </button>
        ))}

        {deferredPrompt && (
          <button
            onClick={handleInstall}
            className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-emerald-400 hover:bg-emerald-400/10 transition-all border border-emerald-400/20 mt-4"
          >
            <Download size={20} />
            <span className="font-medium">Install Desktop App</span>
          </button>
        )}
      </nav>

      <div className="p-4 border-t border-white/10">
        <button 
          onClick={onLogout}
          className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-red-400 hover:bg-red-400/10 transition-all"
        >
          <LogOut size={20} />
          <span className="font-medium">Logout</span>
        </button>
      </div>
    </div>
  );
};

// --- Main App ---

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [view, setView] = useState<View>('dashboard');
  const [preSelectedDeviceId, setPreSelectedDeviceId] = useState<number | null>(null);
  const [devices, setDevices] = useState<Device[]>([]);
  const [inventory, setInventory] = useState<InventoryItem[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [analytics, setAnalytics] = useState<any>(null);
  const [settings, setSettings] = useState<any>({ currency: 'EGP' });
  const [ws, setWs] = useState<WebSocket | null>(null);

  const fetchData = async () => {
    try {
      const [devRes, invRes, anaRes, cusRes, setRes] = await Promise.all([
        fetch('/api/devices'),
        fetch('/api/inventory'),
        fetch('/api/analytics'),
        fetch('/api/customers'),
        fetch('/api/settings')
      ]);

      if (devRes.ok) setDevices(await devRes.json());
      if (invRes.ok) setInventory(await invRes.json());
      if (anaRes.ok) setAnalytics(await anaRes.json());
      if (cusRes.ok) setCustomers(await cusRes.json());
      if (setRes.ok) setSettings(await setRes.json());
    } catch (err) {
      console.error('Fetch error:', err);
    }
  };

  useEffect(() => {
    if (user) {
      fetchData();
      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const socket = new WebSocket(`${protocol}//${window.location.host}`);
      socket.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          if (data.type === 'UPDATE_DEVICES') fetchData();
          if (data.type === 'UPDATE_INVENTORY') fetchData();
          if (data.type === 'UPDATE_DASHBOARD') fetchData();
          if (data.type === 'UPDATE_CUSTOMERS') fetchData();
          if (data.type === 'UPDATE_SETTINGS') fetchData();
        } catch (err) {
          console.error('WS message error:', err);
        }
      };
      socket.onerror = (err) => {
        console.error('WebSocket error:', err);
      };
      setWs(socket);
      return () => socket.close();
    }
  }, [user]);

  const handleAddBuffet = (deviceId: number) => {
    setPreSelectedDeviceId(deviceId);
    setView('buffet');
  };

  if (!user) return <Login onLogin={setUser} />;

  return (
    <div className="flex min-h-screen bg-[#0a0a0a] text-white">
      <Sidebar currentView={view} setView={setView} onLogout={() => setUser(null)} user={user} />
      
      <main className="flex-1 p-8 overflow-y-auto">
        <header className="flex justify-between items-center mb-8">
          <div>
            <h2 className="text-3xl font-bold capitalize">{view.replace('-', ' ')}</h2>
            <p className="text-white/50 text-sm">Welcome back, {user.username}</p>
          </div>
          <div className="flex items-center gap-4">
            <div className="bg-[#151619] border border-white/10 rounded-xl px-4 py-2 flex items-center gap-2">
              <Clock size={16} className="text-emerald-500" />
              <span className="text-sm font-mono">{format(new Date(), 'HH:mm:ss')}</span>
            </div>
          </div>
        </header>

        <AnimatePresence mode="wait">
          {view === 'dashboard' && <Dashboard analytics={analytics} settings={settings} />}
          {view === 'devices' && <Devices devices={devices} inventory={inventory} customers={customers} settings={settings} onAddBuffet={handleAddBuffet} user={user} />}
          {view === 'buffet' && <Buffet devices={devices} inventory={inventory} customers={customers} settings={settings} preSelectedDeviceId={preSelectedDeviceId} onClearPreSelect={() => setPreSelectedDeviceId(null)} />}
          {view === 'inventory' && <Inventory inventory={inventory} settings={settings} user={user} />}
          {view === 'customers' && <Customers customers={customers} />}
          {view === 'users' && user.role === 'admin' && <UsersList />}
          {view === 'settings' && user.role === 'admin' && <Settings settings={settings} />}
        </AnimatePresence>
      </main>
    </div>
  );
}

// --- View Components ---

const Dashboard = ({ analytics, settings }: { analytics: any, settings: any }) => {
  if (!analytics) return null;

  const stats = [
    { label: 'Today Revenue', value: `${analytics.stats?.today_revenue || 0} ${settings.currency || 'EGP'}`, icon: TrendingUp, color: 'text-emerald-500' },
    { label: 'Active Sessions', value: analytics.stats?.active_sessions || 0, icon: Play, color: 'text-blue-500' },
    { label: 'Available Devices', value: analytics.stats?.available_devices || 0, icon: Monitor, color: 'text-purple-500' },
    { label: 'Total Staff', value: '3', icon: Users, color: 'text-orange-500' },
  ];

  return (
    <motion.div 
      initial={{ opacity: 0 }} 
      animate={{ opacity: 1 }} 
      exit={{ opacity: 0 }}
      className="space-y-8"
    >
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {stats.map((stat, i) => (
          <div key={i} className="bg-[#151619] border border-white/10 p-6 rounded-2xl">
            <div className="flex justify-between items-start mb-4">
              <div className={cn("p-3 rounded-xl bg-white/5", stat.color)}>
                <stat.icon size={24} />
              </div>
            </div>
            <p className="text-white/50 text-sm font-medium">{stat.label}</p>
            <h3 className="text-2xl font-bold mt-1">{stat.value}</h3>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div className="bg-[#151619] border border-white/10 p-6 rounded-2xl h-[400px]">
          <h3 className="text-lg font-bold mb-6">Revenue Overview</h3>
          <ResponsiveContainer width="100%" height="85%">
            <LineChart data={analytics.dailyLabels}>
              <CartesianGrid strokeDasharray="3 3" stroke="#ffffff10" vertical={false} />
              <XAxis dataKey="date" stroke="#ffffff50" fontSize={12} tickLine={false} axisLine={false} />
              <YAxis stroke="#ffffff50" fontSize={12} tickLine={false} axisLine={false} />
              <Tooltip 
                contentStyle={{ backgroundColor: '#151619', border: '1px solid #ffffff10', borderRadius: '12px' }}
                itemStyle={{ color: '#10b981' }}
              />
              <Line type="monotone" dataKey="total" stroke="#10b981" strokeWidth={3} dot={{ r: 4, fill: '#10b981' }} />
            </LineChart>
          </ResponsiveContainer>
        </div>

        <div className="bg-[#151619] border border-white/10 p-6 rounded-2xl h-[400px]">
          <h3 className="text-lg font-bold mb-6">Device Usage</h3>
          <ResponsiveContainer width="100%" height="85%">
            <BarChart data={analytics.dailyLabels}>
              <CartesianGrid strokeDasharray="3 3" stroke="#ffffff10" vertical={false} />
              <XAxis dataKey="date" stroke="#ffffff50" fontSize={12} tickLine={false} axisLine={false} />
              <YAxis stroke="#ffffff50" fontSize={12} tickLine={false} axisLine={false} />
              <Tooltip 
                contentStyle={{ backgroundColor: '#151619', border: '1px solid #ffffff10', borderRadius: '12px' }}
                itemStyle={{ color: '#3b82f6' }}
              />
              <Bar dataKey="total" fill="#3b82f6" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="bg-[#151619] border border-white/10 p-8 rounded-2xl">
        <div className="flex items-center gap-4 mb-6">
          <div className="w-12 h-12 bg-blue-500/20 rounded-xl flex items-center justify-center text-blue-500">
            <Monitor size={28} />
          </div>
          <div>
            <h3 className="text-xl font-bold">Desktop Application Features</h3>
            <p className="text-white/50 text-sm">Enhance your management experience with our desktop solutions.</p>
          </div>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="p-6 bg-emerald-500/5 border border-emerald-500/10 rounded-2xl">
            <div className="flex items-center justify-between mb-4">
              <span className="text-lg font-bold text-emerald-500">PWA (Web App)</span>
              <span className="text-[10px] bg-emerald-500 text-white px-2 py-1 rounded-full uppercase font-bold">Recommended</span>
            </div>
            <p className="text-sm text-white/70 mb-4">Install directly from your browser. It works offline and provides a standalone window experience.</p>
            <div className="text-xs font-mono bg-black/40 text-emerald-500 p-3 rounded-xl border border-emerald-500/20">
              Look for the "Install" button in the sidebar or address bar.
            </div>
          </div>
          
          <div className="p-6 bg-blue-500/5 border border-blue-500/10 rounded-2xl">
            <div className="flex items-center justify-between mb-4">
              <span className="text-lg font-bold text-blue-500">Electron (Native)</span>
              <span className="text-[10px] bg-blue-500 text-white px-2 py-1 rounded-full uppercase font-bold">Advanced</span>
            </div>
            <p className="text-sm text-white/70 mb-4">A fully native application for your operating system. Requires local build process.</p>
            <div className="text-xs font-mono bg-black/40 text-blue-400 p-3 rounded-xl border border-blue-500/20">
              Command: npm run electron:build
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  );
};

const Devices = ({ devices, inventory, customers, settings, onAddBuffet, user }: { devices: Device[], inventory: InventoryItem[], customers: Customer[], settings: any, onAddBuffet: (deviceId: number) => void, user: User }) => {
  const [selectedDevice, setSelectedDevice] = useState<Device | null>(null);
  const [showInvoice, setShowInvoice] = useState(false);
  const [sessionItems, setSessionItems] = useState<SessionItem[]>([]);
  const [editingDevice, setEditingDevice] = useState<Device | null>(null);
  const [isAddingDevice, setIsAddingDevice] = useState(false);

  const startSession = async (deviceId: number, customerId: number | null) => {
    try {
      await fetch('/api/sessions/start', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ deviceId, customerId }),
      });
    } catch (err) {
      console.error('Start session error:', err);
    }
  };

  const stopSession = async (device: Device) => {
    try {
      const itemsRes = await fetch(`/api/sessions/${device.session_id}/items`);
      if (itemsRes.ok) {
        const items = await itemsRes.json();
        setSessionItems(items);
        setSelectedDevice(device);
        setShowInvoice(true);
      }
    } catch (err) {
      console.error('Stop session error:', err);
    }
  };

  const finalizeSession = async (totalPrice: number) => {
    if (!selectedDevice) return;
    try {
      await fetch('/api/sessions/stop', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          sessionId: selectedDevice.session_id, 
          deviceId: selectedDevice.id,
          totalPrice 
        }),
      });
      setShowInvoice(false);
      setSelectedDevice(null);
    } catch (err) {
      console.error('Finalize session error:', err);
    }
  };

  const handleSaveDevice = async (e: React.FormEvent) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget as HTMLFormElement);
    const data = {
      name: formData.get('name'),
      type: formData.get('type')
    };

    try {
      if (editingDevice) {
        await fetch(`/api/devices/${editingDevice.id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(data),
        });
      } else {
        await fetch('/api/devices', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(data),
        });
      }
      setEditingDevice(null);
      setIsAddingDevice(false);
    } catch (err) {
      console.error('Save device error:', err);
    }
  };

  const handleDeleteDevice = async (id: number) => {
    if (!confirm('Are you sure you want to delete this device?')) return;
    try {
      await fetch(`/api/devices/${id}`, { method: 'DELETE' });
    } catch (err) {
      console.error('Delete device error:', err);
    }
  };

  return (
    <motion.div 
      initial={{ opacity: 0 }} 
      animate={{ opacity: 1 }} 
      exit={{ opacity: 0 }}
      className="space-y-6"
    >
      {user.role === 'admin' && (
        <div className="flex justify-end">
          <button 
            onClick={() => setIsAddingDevice(true)}
            className="bg-emerald-500 hover:bg-emerald-600 text-white px-4 py-2 rounded-xl flex items-center gap-2 font-bold transition-all"
          >
            <Plus size={18} />
            Add Device
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {devices.map((device) => (
          <DeviceCard 
            key={device.id} 
            device={device} 
            customers={customers}
            settings={settings}
            onStart={(customerId) => startSession(device.id, customerId)}
            onStop={() => stopSession(device)}
            onEdit={() => setEditingDevice(device)}
            onDelete={() => handleDeleteDevice(device.id)}
            onAddBuffet={() => onAddBuffet(device.id)}
            user={user}
          />
        ))}
      </div>

      {(editingDevice || isAddingDevice) && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <motion.div 
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="bg-[#151619] border border-white/10 w-full max-w-md rounded-2xl overflow-hidden shadow-2xl p-6"
          >
            <h3 className="text-xl font-bold mb-6">{editingDevice ? 'Edit Device' : 'Add New Device'}</h3>
            <form onSubmit={handleSaveDevice} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-white/50 uppercase tracking-wider mb-2">Device Name</label>
                <input 
                  name="name"
                  defaultValue={editingDevice?.name || ''}
                  className="w-full bg-black/40 border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-emerald-500"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-white/50 uppercase tracking-wider mb-2">Type</label>
                <select 
                  name="type"
                  defaultValue={editingDevice?.type || 'PC'}
                  className="w-full bg-black/40 border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-emerald-500"
                >
                  <option value="PC">PC</option>
                  <option value="Console">Console</option>
                  <option value="VR">VR</option>
                </select>
              </div>
              <div className="flex gap-4 pt-4">
                <button 
                  type="button"
                  onClick={() => { setEditingDevice(null); setIsAddingDevice(false); }}
                  className="flex-1 bg-white/5 hover:bg-white/10 text-white font-bold py-3 rounded-xl transition-all"
                >
                  Cancel
                </button>
                <button 
                  type="submit"
                  className="flex-1 bg-emerald-500 hover:bg-emerald-600 text-white font-bold py-3 rounded-xl transition-all"
                >
                  Save
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}

      {showInvoice && selectedDevice && (
        <InvoiceModal 
          device={selectedDevice} 
          items={sessionItems} 
          settings={settings}
          onClose={() => setShowInvoice(false)}
          onFinalize={finalizeSession}
        />
      )}
    </motion.div>
  );
};

const DeviceCard: React.FC<{ 
  device: Device, 
  customers: Customer[],
  settings: any,
  onStart: (customerId: number | null) => void | Promise<void>, 
  onStop: () => void | Promise<void>,
  onEdit: () => void,
  onDelete: () => void,
  onAddBuffet: () => void,
  user: User
}> = ({ device, customers, settings, onStart, onStop, onEdit, onDelete, onAddBuffet, user }) => {
  const [elapsed, setElapsed] = useState(0);
  const [selectedCustomerId, setSelectedCustomerId] = useState<string>("");

  useEffect(() => {
    let interval: any;
    if (device.status === 'occupied' && device.start_time) {
      const update = () => {
        const diff = differenceInMinutes(new Date(), new Date(device.start_time!));
        setElapsed(diff);
      };
      update();
      interval = setInterval(update, 60000);
    }
    return () => clearInterval(interval);
  }, [device]);

  const hourlyRate = device.type === 'PC' ? 20 : 30;
  const cost = Math.max(hourlyRate, (elapsed / 60) * hourlyRate);

  return (
    <div className={cn(
      "bg-[#151619] border rounded-2xl p-6 transition-all group relative",
      device.status === 'occupied' ? "border-emerald-500/50 shadow-lg shadow-emerald-500/10" : "border-white/10"
    )}>
      {user.role === 'admin' && (
        <div className="absolute top-4 right-4 flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
          <button onClick={onEdit} className="p-2 bg-white/5 hover:bg-white/10 rounded-lg text-white/50 hover:text-white transition-all">
            <Edit2 size={14} />
          </button>
          <button onClick={onDelete} className="p-2 bg-red-500/10 hover:bg-red-500/20 rounded-lg text-red-500/50 hover:text-red-500 transition-all">
            <Trash2 size={14} />
          </button>
        </div>
      )}

      <div className="flex justify-between items-start mb-6">
        <div className="flex items-center gap-3">
          <div className={cn(
            "w-12 h-12 rounded-xl flex items-center justify-center",
            device.status === 'occupied' ? "bg-emerald-500/20 text-emerald-500" : "bg-white/5 text-white/30"
          )}>
            <Monitor size={24} />
          </div>
          <div>
            <h4 className="font-bold text-lg">{device.name}</h4>
            <span className="text-xs text-white/50 uppercase tracking-widest">
              {device.type} {device.customer_name && `• ${device.customer_name}`}
            </span>
          </div>
        </div>
        <div className={cn(
          "px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider",
          device.status === 'available' ? "bg-emerald-500/10 text-emerald-500" : "bg-blue-500/10 text-blue-500"
        )}>
          {device.status}
        </div>
      </div>

      {device.status === 'occupied' ? (
        <div className="space-y-4">
          <div className="flex justify-between items-end">
            <div>
              <p className="text-xs text-white/50 mb-1">Time Elapsed</p>
              <p className="text-2xl font-mono font-bold">
                {Math.floor(elapsed / 60)}h {elapsed % 60}m
              </p>
            </div>
            <div className="text-right">
              <p className="text-xs text-white/50 mb-1">Current Cost</p>
              <p className="text-2xl font-bold text-emerald-500">{cost.toFixed(2)} {settings.currency || 'EGP'}</p>
            </div>
          </div>
          <div className="flex gap-3">
            <button 
              onClick={() => onAddBuffet()}
              className="flex-1 bg-white/5 hover:bg-white/10 text-white font-bold py-3 rounded-xl flex items-center justify-center gap-2 transition-all"
            >
              <Coffee size={18} />
              Buffet
            </button>
            <button 
              onClick={() => onStop()}
              className="flex-1 bg-red-500 hover:bg-red-600 text-white font-bold py-3 rounded-xl flex items-center justify-center gap-2 transition-all"
            >
              <Square size={18} fill="currentColor" />
              Stop
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="p-4 bg-white/5 rounded-xl">
            <p className="text-xs text-white/50 mb-2">Assign Customer (Optional)</p>
            <select 
              value={selectedCustomerId}
              onChange={(e) => setSelectedCustomerId(e.target.value)}
              className="w-full bg-black/40 border border-white/10 rounded-lg px-2 py-1 text-xs text-white focus:outline-none"
            >
              <option value="">Walk-in Customer</option>
              {customers.map(c => (
                <option key={c.id} value={c.id}>{c.name} ({c.tier})</option>
              ))}
            </select>
          </div>
          <button 
            onClick={() => onStart(selectedCustomerId ? parseInt(selectedCustomerId) : null)}
            className="w-full bg-emerald-500 hover:bg-emerald-600 text-white font-bold py-3 rounded-xl flex items-center justify-center gap-2 transition-all"
          >
            <Play size={18} fill="currentColor" />
            Start Session
          </button>
        </div>
      )}
    </div>
  );
};

const InvoiceModal = ({ device, items, settings, onClose, onFinalize }: { device: Device, items: SessionItem[], settings: any, onClose: () => void, onFinalize: (total: number) => void }) => {
  const elapsed = differenceInMinutes(new Date(), new Date(device.start_time!));
  const hourlyRate = device.type === 'PC' ? 20 : 30;
  const timeCost = Math.max(hourlyRate, (elapsed / 60) * hourlyRate);
  const buffetCost = items.reduce((sum, item) => sum + (item.price_at_time * item.quantity), 0);
  const total = timeCost + buffetCost;
  const currency = settings.currency || 'EGP';

  const generatePDF = () => {
    const doc = new jsPDF();
    doc.setFontSize(20);
    doc.text('GAMING CENTER INVOICE', 105, 20, { align: 'center' });
    
    doc.setFontSize(12);
    doc.text(`Device: ${device.name}`, 20, 40);
    doc.text(`Date: ${format(new Date(), 'yyyy-MM-dd HH:mm')}`, 20, 50);
    
    const tableData = [
      ['Time Usage', `${Math.floor(elapsed / 60)}h ${elapsed % 60}m`, `${timeCost.toFixed(2)} ${currency}`],
      ...items.map(i => [i.name, `x${i.quantity}`, `${(i.price_at_time * i.quantity).toFixed(2)} ${currency}`]),
      ['TOTAL', '', `${total.toFixed(2)} ${currency}`]
    ];

    autoTable(doc, {
      startY: 60,
      head: [['Description', 'Qty/Time', 'Price']],
      body: tableData,
      theme: 'grid',
      headStyles: { fillColor: [16, 185, 129] }
    });

    doc.save(`invoice-${device.name}-${Date.now()}.pdf`);
  };

  return (
    <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <motion.div 
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        className="bg-[#151619] border border-white/10 w-full max-w-lg rounded-2xl overflow-hidden shadow-2xl"
      >
        <div className="p-6 border-b border-white/10 flex justify-between items-center">
          <h3 className="text-xl font-bold">Session Summary</h3>
          <button onClick={onClose} className="text-white/50 hover:text-white"><Minus /></button>
        </div>
        
        <div className="p-6 space-y-6">
          <div className="grid grid-cols-2 gap-4">
            <div className="p-4 bg-white/5 rounded-xl">
              <p className="text-xs text-white/50 mb-1">Device</p>
              <p className="font-bold">{device.name}</p>
            </div>
            <div className="p-4 bg-white/5 rounded-xl">
              <p className="text-xs text-white/50 mb-1">Duration</p>
              <p className="font-bold">{Math.floor(elapsed / 60)}h {elapsed % 60}m</p>
            </div>
          </div>

          <div className="space-y-3">
            <h4 className="text-xs font-bold text-white/30 uppercase tracking-widest">Charges</h4>
            <div className="flex justify-between text-sm">
              <span className="text-white/70">Time Usage</span>
              <span className="font-mono">{timeCost.toFixed(2)} {currency}</span>
            </div>
            {items.map((item, i) => (
              <div key={i} className="flex justify-between text-sm">
                <span className="text-white/70">{item.name} (x{item.quantity})</span>
                <span className="font-mono">{(item.price_at_time * item.quantity).toFixed(2)} {currency}</span>
              </div>
            ))}
            <div className="pt-4 border-t border-white/10 flex justify-between items-center">
              <span className="font-bold text-lg">Total Amount</span>
              <span className="text-2xl font-bold text-emerald-500">{total.toFixed(2)} {currency}</span>
            </div>
          </div>
        </div>

        <div className="p-6 bg-white/5 flex gap-4">
          <button 
            onClick={generatePDF}
            className="flex-1 bg-white/10 hover:bg-white/20 text-white font-bold py-3 rounded-xl flex items-center justify-center gap-2 transition-all"
          >
            <Download size={18} />
            PDF Invoice
          </button>
          <button 
            onClick={() => onFinalize(total)}
            className="flex-1 bg-emerald-500 hover:bg-emerald-600 text-white font-bold py-3 rounded-xl flex items-center justify-center gap-2 transition-all"
          >
            <CheckCircle2 size={18} />
            Paid & Close
          </button>
        </div>
      </motion.div>
    </div>
  );
};

const Buffet = ({ devices, inventory, customers, settings, preSelectedDeviceId, onClearPreSelect }: { devices: Device[], inventory: InventoryItem[], customers: Customer[], settings: any, preSelectedDeviceId: number | null, onClearPreSelect: () => void }) => {
  const [cart, setCart] = useState<{item: InventoryItem, qty: number}[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCustomerId, setSelectedCustomerId] = useState<string>("");
  const [selectedDeviceId, setSelectedDeviceId] = useState<string>(preSelectedDeviceId?.toString() || "");
  const currency = settings.currency || 'EGP';

  useEffect(() => {
    if (preSelectedDeviceId) {
      setSelectedDeviceId(preSelectedDeviceId.toString());
      setSelectedCustomerId("");
    }
  }, [preSelectedDeviceId]);

  const activeDevices = devices.filter(d => d.status === 'occupied');

  const filteredItems = inventory.filter(i => 
    i.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const addToCart = (item: InventoryItem) => {
    setCart(prev => {
      const existing = prev.find(c => c.item.id === item.id);
      if (existing) {
        return prev.map(c => c.item.id === item.id ? { ...c, qty: c.qty + 1 } : c);
      }
      return [...prev, { item, qty: 1 }];
    });
  };

  const removeFromCart = (id: number) => {
    setCart(prev => prev.filter(c => c.item.id !== id));
  };

  const total = cart.reduce((sum, c) => sum + (c.item.price * c.qty), 0);

  const handleCheckout = async () => {
    try {
      const device = devices.find(d => d.id.toString() === selectedDeviceId);
      const sessionId = device?.session_id || null;

      const res = await fetch('/api/buffet/order', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          sessionId: sessionId, 
          customerId: selectedCustomerId ? parseInt(selectedCustomerId) : null,
          items: cart.map(c => ({ id: c.item.id, quantity: c.qty, price: c.item.price }))
        }),
      });
      if (res.ok) {
        setCart([]);
        setSelectedCustomerId("");
        setSelectedDeviceId("");
        onClearPreSelect();
        alert(sessionId ? `Items added to ${device?.name} session!` : 'Direct Sale Completed!');
      }
    } catch (err) {
      console.error('Checkout error:', err);
    }
  };

  return (
    <motion.div 
      initial={{ opacity: 0 }} 
      animate={{ opacity: 1 }} 
      exit={{ opacity: 0 }}
      className="grid grid-cols-1 lg:grid-cols-3 gap-8"
    >
      <div className="lg:col-span-2 space-y-6">
        <div className="flex gap-4">
          <div className="relative flex-1">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-white/30" size={20} />
            <input 
              type="text" 
              placeholder="Search items..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full bg-[#151619] border border-white/10 rounded-2xl pl-12 pr-4 py-4 text-white focus:outline-none focus:border-emerald-500 transition-all"
            />
          </div>
          <div className="w-64">
            <select 
              value={selectedCustomerId}
              onChange={(e) => setSelectedCustomerId(e.target.value)}
              className="w-full h-full bg-[#151619] border border-white/10 rounded-2xl px-4 text-white focus:outline-none focus:border-emerald-500 transition-all"
            >
              <option value="">Walk-in Customer</option>
              {customers.map(c => (
                <option key={c.id} value={c.id}>{c.name} ({c.tier})</option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
          {filteredItems.map(item => (
            <button 
              key={item.id}
              onClick={() => addToCart(item)}
              disabled={item.stock <= 0}
              className="bg-[#151619] border border-white/10 p-4 rounded-2xl text-left hover:border-emerald-500/50 transition-all group disabled:opacity-50"
            >
              <div className="w-12 h-12 bg-white/5 rounded-xl flex items-center justify-center mb-3 group-hover:bg-emerald-500/10 transition-all">
                <Coffee className="text-white/30 group-hover:text-emerald-500" size={24} />
              </div>
              <h5 className="font-bold mb-1">{item.name}</h5>
              <div className="flex justify-between items-center">
                <span className="text-emerald-500 font-bold">{item.price} {currency}</span>
                <span className="text-[10px] text-white/30 uppercase">Stock: {item.stock}</span>
              </div>
            </button>
          ))}
        </div>
      </div>

      <div className="bg-[#151619] border border-white/10 rounded-2xl flex flex-col h-[calc(100vh-200px)] sticky top-8">
        <div className="p-6 border-b border-white/10">
          <h3 className="text-xl font-bold">Current Order</h3>
        </div>
        
        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          {cart.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-white/20">
              <Coffee size={48} className="mb-4" />
              <p>Your cart is empty</p>
            </div>
          ) : (
            cart.map(c => (
              <div key={c.item.id} className="flex justify-between items-center">
                <div>
                  <p className="font-bold">{c.item.name}</p>
                  <p className="text-xs text-white/50">x{c.qty} @ {c.item.price} {currency}</p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="font-mono font-bold">{(c.item.price * c.qty).toFixed(2)}</span>
                  <button onClick={() => removeFromCart(c.item.id)} className="text-red-400 hover:text-red-300"><Minus size={16} /></button>
                </div>
              </div>
            ))
          )}
        </div>

        <div className="p-6 bg-white/5 space-y-4">
          <div className="space-y-3">
            <div>
              <label className="text-[10px] font-bold text-white/30 uppercase tracking-widest mb-1 block">Assign to Device (Optional)</label>
              <select 
                value={selectedDeviceId}
                onChange={(e) => {
                  setSelectedDeviceId(e.target.value);
                  if (e.target.value) setSelectedCustomerId("");
                }}
                className="w-full bg-black/40 border border-white/10 rounded-xl px-4 py-2 text-sm text-white focus:outline-none focus:border-emerald-500"
              >
                <option value="">Direct Sale (Cash)</option>
                {activeDevices.map(d => (
                  <option key={d.id} value={d.id}>{d.name} ({d.customer_name || 'Guest'})</option>
                ))}
              </select>
            </div>

            {!selectedDeviceId && (
              <div>
                <label className="text-[10px] font-bold text-white/30 uppercase tracking-widest mb-1 block">Customer (Optional)</label>
                <select 
                  value={selectedCustomerId}
                  onChange={(e) => setSelectedCustomerId(e.target.value)}
                  className="w-full bg-black/40 border border-white/10 rounded-xl px-4 py-2 text-sm text-white focus:outline-none focus:border-emerald-500"
                >
                  <option value="">Guest Customer</option>
                  {customers.map(c => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
              </div>
            )}
          </div>

          <div className="pt-4 border-t border-white/10 flex justify-between items-center">
            <span className="text-white/50">Total</span>
            <span className="text-2xl font-bold text-emerald-500">{total.toFixed(2)} {currency}</span>
          </div>
          <button 
            onClick={handleCheckout}
            disabled={cart.length === 0}
            className="w-full bg-emerald-500 hover:bg-emerald-600 disabled:bg-white/10 disabled:text-white/30 text-white font-bold py-4 rounded-xl transition-all shadow-lg shadow-emerald-500/20"
          >
            {selectedDeviceId ? 'Add to Device Bill' : 'Complete Sale'}
          </button>
        </div>
      </div>
    </motion.div>
  );
};

const Inventory = ({ inventory, settings, user }: { inventory: InventoryItem[], settings: any, user: User }) => {
  const [isAddingItem, setIsAddingItem] = useState(false);
  const currency = settings.currency || 'EGP';

  const handleAddItem = async (e: React.FormEvent) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget as HTMLFormElement);
    const data = {
      name: formData.get('name'),
      price: parseFloat(formData.get('price') as string),
      stock: parseInt(formData.get('stock') as string),
      category: formData.get('category')
    };

    try {
      await fetch('/api/inventory', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      setIsAddingItem(false);
    } catch (err) {
      console.error('Add item error:', err);
    }
  };

  const handleDeleteItem = async (id: number) => {
    if (!confirm('Are you sure you want to delete this item?')) return;
    try {
      await fetch(`/api/inventory/${id}`, { method: 'DELETE' });
    } catch (err) {
      console.error('Delete item error:', err);
    }
  };

  const updateStock = async (id: number, currentStock: number, currentPrice: number, delta: number) => {
    try {
      await fetch('/api/inventory/update', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, stock: currentStock + delta, price: currentPrice }),
      });
    } catch (err) {
      console.error('Update stock error:', err);
    }
  };

  return (
    <motion.div 
      initial={{ opacity: 0 }} 
      animate={{ opacity: 1 }} 
      exit={{ opacity: 0 }}
      className="space-y-6"
    >
      {user.role === 'admin' && (
        <div className="flex justify-end">
          <button 
            onClick={() => setIsAddingItem(true)}
            className="bg-emerald-500 hover:bg-emerald-600 text-white px-4 py-2 rounded-xl flex items-center gap-2 font-bold transition-all"
          >
            <Plus size={18} />
            Add Item
          </button>
        </div>
      )}

      <div className="bg-[#151619] border border-white/10 rounded-2xl overflow-hidden">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-white/5">
              <th className="px-6 py-4 text-xs font-bold text-white/30 uppercase tracking-widest">Item Name</th>
              <th className="px-6 py-4 text-xs font-bold text-white/30 uppercase tracking-widest">Category</th>
              <th className="px-6 py-4 text-xs font-bold text-white/30 uppercase tracking-widest">Price</th>
              <th className="px-6 py-4 text-xs font-bold text-white/30 uppercase tracking-widest">Stock</th>
              <th className="px-6 py-4 text-xs font-bold text-white/30 uppercase tracking-widest text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/5">
            {inventory.map((item) => (
              <tr key={item.id} className="hover:bg-white/5 transition-colors">
                <td className="px-6 py-4 font-bold">{item.name}</td>
                <td className="px-6 py-4 text-white/50">{item.category}</td>
                <td className="px-6 py-4 font-mono">{item.price} {currency}</td>
                <td className="px-6 py-4">
                  <div className="flex items-center gap-3">
                    <button 
                      onClick={() => updateStock(item.id, item.stock, item.price, -1)}
                      className="p-1 hover:bg-white/10 rounded"
                    >
                      <Minus size={14} />
                    </button>
                    <span className={cn(
                      "font-mono font-bold",
                      item.stock < 10 ? "text-red-400" : "text-emerald-500"
                    )}>{item.stock}</span>
                    <button 
                      onClick={() => updateStock(item.id, item.stock, item.price, 1)}
                      className="p-1 hover:bg-white/10 rounded"
                    >
                      <Plus size={14} />
                    </button>
                  </div>
                </td>
                <td className="px-6 py-4 text-right">
                  {user.role === 'admin' && (
                    <button 
                      onClick={() => handleDeleteItem(item.id)}
                      className="text-red-400 hover:text-red-300 p-2"
                    >
                      <Trash2 size={18} />
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {isAddingItem && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <motion.div 
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="bg-[#151619] border border-white/10 w-full max-w-md rounded-2xl overflow-hidden shadow-2xl p-6"
          >
            <h3 className="text-xl font-bold mb-6">Add New Item</h3>
            <form onSubmit={handleAddItem} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-white/50 uppercase tracking-wider mb-2">Item Name</label>
                <input 
                  name="name"
                  className="w-full bg-black/40 border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-emerald-500"
                  required
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-white/50 uppercase tracking-wider mb-2">Price</label>
                  <input 
                    name="price"
                    type="number"
                    step="0.01"
                    className="w-full bg-black/40 border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-emerald-500"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-white/50 uppercase tracking-wider mb-2">Initial Stock</label>
                  <input 
                    name="stock"
                    type="number"
                    className="w-full bg-black/40 border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-emerald-500"
                    required
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-white/50 uppercase tracking-wider mb-2">Category</label>
                <select 
                  name="category"
                  className="w-full bg-black/40 border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-emerald-500"
                >
                  <option value="Drinks">Drinks</option>
                  <option value="Snacks">Snacks</option>
                  <option value="Food">Food</option>
                  <option value="Other">Other</option>
                </select>
              </div>
              <div className="flex gap-4 pt-4">
                <button 
                  type="button"
                  onClick={() => setIsAddingItem(false)}
                  className="flex-1 bg-white/5 hover:bg-white/10 text-white font-bold py-3 rounded-xl transition-all"
                >
                  Cancel
                </button>
                <button 
                  type="submit"
                  className="flex-1 bg-emerald-500 hover:bg-emerald-600 text-white font-bold py-3 rounded-xl transition-all"
                >
                  Add Item
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </motion.div>
  );
};

const Settings = ({ settings }: { settings: any }) => {
  const [currency, setCurrency] = useState(settings.currency || 'EGP');

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await fetch('/api/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ key: 'currency', value: currency }),
      });
      alert('Settings saved!');
    } catch (err) {
      console.error('Save settings error:', err);
    }
  };

  return (
    <motion.div 
      initial={{ opacity: 0 }} 
      animate={{ opacity: 1 }} 
      exit={{ opacity: 0 }}
      className="max-w-2xl"
    >
      <div className="bg-[#151619] border border-white/10 rounded-2xl p-8">
        <h3 className="text-xl font-bold mb-8">General Settings</h3>
        <form onSubmit={handleSave} className="space-y-6">
          <div>
            <label className="block text-xs font-semibold text-white/50 uppercase tracking-wider mb-2">Currency Symbol (e.g., $, EGP, SAR)</label>
            <input 
              type="text" 
              value={currency}
              onChange={(e) => setCurrency(e.target.value)}
              className="w-full bg-black/40 border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-emerald-500 transition-colors"
              placeholder="Enter currency symbol"
              required
            />
          </div>
          <button 
            type="submit"
            className="bg-emerald-500 hover:bg-emerald-600 text-white font-bold px-8 py-3 rounded-xl transition-all shadow-lg shadow-emerald-500/20"
          >
            Save Settings
          </button>
        </form>

        <div className="mt-12 pt-8 border-t border-white/10">
          <h3 className="text-xl font-bold mb-4 flex items-center gap-2">
            <Monitor className="text-emerald-500" size={24} />
            Desktop Application
          </h3>
          <p className="text-white/50 text-sm mb-6">
            You can now use Gaming Center Manager as a standalone desktop application. 
            This provides a more immersive experience and better performance.
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="bg-black/40 border border-white/10 rounded-xl p-4">
              <h4 className="font-bold text-sm mb-2">PWA Mode</h4>
              <p className="text-xs text-white/30 mb-4">Install directly from your browser's address bar.</p>
              <div className="text-xs font-mono bg-emerald-500/10 text-emerald-500 p-2 rounded">
                Click the "Install" icon in your URL bar
              </div>
            </div>
            <div className="bg-black/40 border border-white/10 rounded-xl p-4">
              <h4 className="font-bold text-sm mb-2">Electron Build</h4>
              <p className="text-xs text-white/30 mb-4">Build a native executable for Windows, Mac, or Linux.</p>
              <div className="text-xs font-mono bg-white/5 text-white/50 p-2 rounded">
                npm run electron:build
              </div>
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  );
};

const UsersList = () => {
  const [users, setUsers] = useState<any[]>([]);
  const [showAdd, setShowAdd] = useState(false);
  const [editingUser, setEditingUser] = useState<any>(null);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('staff');

  const fetchUsers = async () => {
    const res = await fetch('/api/users');
    if (res.ok) setUsers(await res.json());
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const url = editingUser ? `/api/users/${editingUser.id}` : '/api/users';
    const method = editingUser ? 'PUT' : 'POST';
    
    const res = await fetch(url, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password: password || undefined, role }),
    });

    if (res.ok) {
      setShowAdd(false);
      setEditingUser(null);
      setUsername('');
      setPassword('');
      setRole('staff');
      fetchUsers();
    } else {
      const data = await res.json();
      alert(data.error || 'Failed to save user');
    }
  };

  const handleDelete = async (id: number) => {
    if (confirm('Are you sure you want to delete this user?')) {
      const res = await fetch(`/api/users/${id}`, { method: 'DELETE' });
      if (res.ok) fetchUsers();
    }
  };

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-8">
      <div className="flex justify-between items-center">
        <h3 className="text-2xl font-bold">User Accounts</h3>
        <button 
          onClick={() => { setShowAdd(true); setEditingUser(null); setUsername(''); setPassword(''); setRole('staff'); }}
          className="bg-emerald-500 hover:bg-emerald-600 text-white px-6 py-2 rounded-xl flex items-center gap-2 transition-all font-bold"
        >
          <Plus size={20} /> Add New User
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {users.map(u => (
          <div key={u.id} className="bg-[#151619] border border-white/10 rounded-2xl p-6 space-y-4">
            <div className="flex justify-between items-start">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-white/5 rounded-xl flex items-center justify-center">
                  <Shield className={u.role === 'admin' ? "text-emerald-500" : "text-white/30"} size={20} />
                </div>
                <div>
                  <p className="font-bold text-lg">{u.username}</p>
                  <p className="text-xs text-white/50 uppercase tracking-widest">{u.role}</p>
                </div>
              </div>
              <div className="flex gap-2">
                <button 
                  onClick={() => {
                    setEditingUser(u);
                    setUsername(u.username);
                    setRole(u.role);
                    setPassword('');
                    setShowAdd(true);
                  }}
                  className="p-2 hover:bg-white/5 rounded-lg text-white/50 hover:text-white transition-colors"
                >
                  <Edit2 size={16} />
                </button>
                <button 
                  onClick={() => handleDelete(u.id)}
                  className="p-2 hover:bg-red-500/10 rounded-lg text-white/50 hover:text-red-400 transition-colors"
                >
                  <Trash2 size={16} />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {showAdd && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="bg-[#151619] border border-white/10 w-full max-w-md rounded-2xl p-8">
            <h3 className="text-xl font-bold mb-6">{editingUser ? 'Edit User' : 'Add New User'}</h3>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-white/30 uppercase mb-2">Username</label>
                <input 
                  type="text" 
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="w-full bg-black/40 border border-white/10 rounded-xl px-4 py-2 text-white focus:outline-none focus:border-emerald-500"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-white/30 uppercase mb-2">
                  {editingUser ? 'New Password (Leave blank to keep current)' : 'Password'}
                </label>
                <input 
                  type="password" 
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full bg-black/40 border border-white/10 rounded-xl px-4 py-2 text-white focus:outline-none focus:border-emerald-500"
                  required={!editingUser}
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-white/30 uppercase mb-2">Role</label>
                <select 
                  value={role}
                  onChange={(e) => setRole(e.target.value)}
                  className="w-full bg-black/40 border border-white/10 rounded-xl px-4 py-2 text-white focus:outline-none focus:border-emerald-500"
                >
                  <option value="staff">Staff</option>
                  <option value="admin">Admin</option>
                </select>
              </div>
              <div className="flex gap-4 pt-4">
                <button type="button" onClick={() => setShowAdd(false)} className="flex-1 bg-white/5 hover:bg-white/10 text-white font-bold py-3 rounded-xl">Cancel</button>
                <button type="submit" className="flex-1 bg-emerald-500 hover:bg-emerald-600 text-white font-bold py-3 rounded-xl">Save User</button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </motion.div>
  );
};

const Customers = ({ customers }: { customers: Customer[] }) => {
  const [showAdd, setShowAdd] = useState(false);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/customers', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, phone }),
    });
    if (res.ok) {
      setShowAdd(false);
      setName('');
      setPhone('');
    } else {
      alert('Error adding customer (Phone might be duplicate)');
    }
  };

  return (
    <motion.div 
      initial={{ opacity: 0 }} 
      animate={{ opacity: 1 }} 
      exit={{ opacity: 0 }}
      className="space-y-6"
    >
      <div className="flex justify-between items-center">
        <h3 className="text-xl font-bold">Loyalty Members</h3>
        <button 
          onClick={() => setShowAdd(true)}
          className="bg-emerald-500 hover:bg-emerald-600 text-white px-4 py-2 rounded-xl flex items-center gap-2 transition-all"
        >
          <Plus size={18} />
          Add Member
        </button>
      </div>

      {showAdd && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <motion.div 
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="bg-[#151619] border border-white/10 w-full max-w-md rounded-2xl p-8 shadow-2xl"
          >
            <h3 className="text-xl font-bold mb-6">New Loyalty Member</h3>
            <form onSubmit={handleAdd} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-white/50 uppercase mb-2">Full Name</label>
                <input 
                  type="text" 
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full bg-black/40 border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-emerald-500"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-white/50 uppercase mb-2">Phone Number</label>
                <input 
                  type="text" 
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full bg-black/40 border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-emerald-500"
                  required
                />
              </div>
              <div className="flex gap-4 pt-4">
                <button 
                  type="button"
                  onClick={() => setShowAdd(false)}
                  className="flex-1 bg-white/5 hover:bg-white/10 text-white font-bold py-3 rounded-xl"
                >
                  Cancel
                </button>
                <button 
                  type="submit"
                  className="flex-1 bg-emerald-500 hover:bg-emerald-600 text-white font-bold py-3 rounded-xl"
                >
                  Register
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}

      <div className="bg-[#151619] border border-white/10 rounded-2xl overflow-hidden">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-white/5">
              <th className="px-6 py-4 text-xs font-bold text-white/30 uppercase tracking-widest">Name</th>
              <th className="px-6 py-4 text-xs font-bold text-white/30 uppercase tracking-widest">Phone</th>
              <th className="px-6 py-4 text-xs font-bold text-white/30 uppercase tracking-widest">Points</th>
              <th className="px-6 py-4 text-xs font-bold text-white/30 uppercase tracking-widest">Total Spent</th>
              <th className="px-6 py-4 text-xs font-bold text-white/30 uppercase tracking-widest">Tier</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/5">
            {customers.map(c => (
              <tr key={c.id} className="hover:bg-white/5 transition-colors">
                <td className="px-6 py-4 font-bold">{c.name}</td>
                <td className="px-6 py-4 text-white/50">{c.phone}</td>
                <td className="px-6 py-4 font-mono text-emerald-500">{c.points}</td>
                <td className="px-6 py-4 font-mono">{c.total_spent.toFixed(2)} EGP</td>
                <td className="px-6 py-4">
                  <span className={cn(
                    "px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider",
                    c.tier === 'Gold' ? "bg-yellow-500/20 text-yellow-500" :
                    c.tier === 'Silver' ? "bg-slate-400/20 text-slate-400" :
                    "bg-orange-700/20 text-orange-700"
                  )}>
                    {c.tier}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </motion.div>
  );
};
