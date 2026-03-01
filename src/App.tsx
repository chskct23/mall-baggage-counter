import { useState, useEffect, useCallback } from 'react'
import './App.css'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Progress } from '@/components/ui/progress'
import { Textarea } from '@/components/ui/textarea'
import { Separator } from '@/components/ui/separator'
import {
  Home, Package, Bell, User, QrCode, MapPin, Clock, Shield,
  Star, ChevronRight, Plus, Camera, CheckCircle, AlertTriangle,
  Navigation, List, ArrowLeft, Lock, FileText, DollarSign,
  Luggage, ScanLine, Timer, XCircle, Search,
  ShieldCheck, Clipboard, MessageSquare, TrendingUp
} from 'lucide-react'

// ==================== TYPES ====================

interface Counter {
  id: string
  name: string
  location: string
  floor: string
  totalSlots: number
  availableSlots: number
  distance: string
  hours: string
  pricePerHour: number
}

interface BagItem {
  id: string
  name: string
  description: string
}

interface Bag {
  id: string
  counterId: string
  counterName: string
  counterLocation: string
  checkInTime: Date
  estimatedPickup: Date | null
  status: 'stored' | 'ready' | 'collected'
  sealNumber: string
  sealIntact: boolean
  items: BagItem[]
  insuranceTier: 'none' | 'basic' | 'standard' | 'premium'
  qrCode: string
  rated: boolean
}

interface AppNotification {
  id: string
  title: string
  message: string
  time: Date
  type: 'reminder' | 'alert' | 'geofence' | 'waitlist' | 'info'
  read: boolean
}

interface WaitlistEntry {
  id: string
  counterId: string
  counterName: string
  position: number
  estimatedWait: string
  joinedAt: Date
}

// ==================== MOCK DATA ====================

const MOCK_COUNTERS: Counter[] = [
  { id: 'c1', name: 'Counter A', location: 'Near Main Entrance', floor: 'Level 1', totalSlots: 12, availableSlots: 5, distance: '1 min walk', hours: '10:00 AM - 10:00 PM', pricePerHour: 25 },
  { id: 'c2', name: 'Counter B', location: 'Food Court Area', floor: 'Level 2', totalSlots: 8, availableSlots: 0, distance: '3 min walk', hours: '10:00 AM - 10:00 PM', pricePerHour: 20 },
  { id: 'c3', name: 'Counter C', location: 'Cinema Wing', floor: 'Level 3', totalSlots: 10, availableSlots: 2, distance: '5 min walk', hours: '10:00 AM - 10:00 PM', pricePerHour: 20 },
  { id: 'c4', name: 'Counter D', location: 'Parking Entrance', floor: 'Level B1', totalSlots: 15, availableSlots: 9, distance: '4 min walk', hours: '8:00 AM - 11:00 PM', pricePerHour: 15 },
  { id: 'c5', name: 'Counter E', location: 'Department Store', floor: 'Level 1', totalSlots: 6, availableSlots: 0, distance: '6 min walk', hours: '10:00 AM - 9:00 PM', pricePerHour: 30 },
]

const MOCK_BAGS: Bag[] = [
  {
    id: 'BAG-2847',
    counterId: 'c1',
    counterName: 'Counter A',
    counterLocation: 'Near Main Entrance, Level 1',
    checkInTime: new Date(Date.now() - 3 * 60 * 60 * 1000),
    estimatedPickup: new Date(Date.now() + 2 * 60 * 60 * 1000),
    status: 'stored',
    sealNumber: 'SEAL-9827-XK',
    sealIntact: true,
    items: [
      { id: 'i1', name: 'Laptop', description: 'MacBook Air M2, Silver' },
      { id: 'i2', name: 'Shopping Bags', description: '3 paper bags from Uniqlo' },
    ],
    insuranceTier: 'standard',
    qrCode: 'BAG-2847-QR-TOKEN',
    rated: false,
  },
  {
    id: 'BAG-1923',
    counterId: 'c3',
    counterName: 'Counter C',
    counterLocation: 'Cinema Wing, Level 3',
    checkInTime: new Date(Date.now() - 24 * 60 * 60 * 1000),
    estimatedPickup: null,
    status: 'collected',
    sealNumber: 'SEAL-4521-MN',
    sealIntact: true,
    items: [
      { id: 'i3', name: 'Backpack', description: 'Black Nike backpack' },
    ],
    insuranceTier: 'none',
    qrCode: 'BAG-1923-QR-TOKEN',
    rated: true,
  },
]

const MOCK_NOTIFICATIONS: AppNotification[] = [
  { id: 'n1', title: 'Bag Reminder', message: 'Your bag has been stored for 3 hours at Counter A, Level 1.', time: new Date(Date.now() - 30 * 60 * 1000), type: 'reminder', read: false },
  { id: 'n2', title: 'Closing Soon', message: 'Counter A closes at 10:00 PM. Please pick up your bag before then.', time: new Date(Date.now() - 60 * 60 * 1000), type: 'alert', read: false },
  { id: 'n3', title: 'Waitlist Update', message: 'A slot opened at Counter B! You have 10 minutes to check in.', time: new Date(Date.now() - 2 * 60 * 60 * 1000), type: 'waitlist', read: true },
  { id: 'n4', title: 'Pickup Confirmed', message: 'Your bag BAG-1923 has been collected. Thank you!', time: new Date(Date.now() - 24 * 60 * 60 * 1000), type: 'info', read: true },
]

// ==================== UTILITY FUNCTIONS ====================

function getAvailabilityColor(available: number, total: number): string {
  const ratio = available / total
  if (ratio > 0.5) return 'bg-emerald-500'
  if (ratio > 0) return 'bg-amber-500'
  return 'bg-red-500'
}

function getAvailabilityBadge(available: number, total: number) {
  const ratio = available / total
  if (ratio > 0.5) return 'default' as const
  if (ratio > 0) return 'secondary' as const
  return 'destructive' as const
}

function formatTime(date: Date): string {
  return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
}

function formatDate(date: Date): string {
  return date.toLocaleDateString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })
}

function timeAgo(date: Date): string {
  const seconds = Math.floor((Date.now() - date.getTime()) / 1000)
  if (seconds < 60) return 'Just now'
  const minutes = Math.floor(seconds / 60)
  if (minutes < 60) return `${minutes}m ago`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `${hours}h ago`
  const days = Math.floor(hours / 24)
  return `${days}d ago`
}

function generateQRSVG(text: string, size: number = 200): string {
  let hash = 0
  for (let i = 0; i < text.length; i++) {
    const char = text.charCodeAt(i)
    hash = ((hash << 5) - hash) + char
    hash = hash & hash
  }
  const grid = 21
  const cellSize = size / grid
  let rects = ''
  const drawFinder = (ox: number, oy: number) => {
    for (let r = 0; r < 7; r++) {
      for (let c = 0; c < 7; c++) {
        const isBorder = r === 0 || r === 6 || c === 0 || c === 6
        const isInner = r >= 2 && r <= 4 && c >= 2 && c <= 4
        if (isBorder || isInner) {
          rects += `<rect x="${(ox + c) * cellSize}" y="${(oy + r) * cellSize}" width="${cellSize}" height="${cellSize}" fill="#1e293b"/>`
        }
      }
    }
  }
  drawFinder(0, 0)
  drawFinder(grid - 7, 0)
  drawFinder(0, grid - 7)
  const seed = Math.abs(hash)
  for (let r = 0; r < grid; r++) {
    for (let c = 0; c < grid; c++) {
      const inFinder = (r < 8 && c < 8) || (r < 8 && c > grid - 9) || (r > grid - 9 && c < 8)
      if (!inFinder) {
        const val = ((seed * (r * grid + c + 1)) % 100)
        if (val < 40) {
          rects += `<rect x="${c * cellSize}" y="${r * cellSize}" width="${cellSize}" height="${cellSize}" fill="#1e293b"/>`
        }
      }
    }
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}"><rect width="${size}" height="${size}" fill="white"/>${rects}</svg>`
}

// ==================== MAIN APP ====================

type Page = 'home' | 'bags' | 'notifications' | 'profile'
type SubPage = null | 'counter-detail' | 'dropoff-flow' | 'bag-detail' | 'waitlist' | 'rating'

function App() {
  const [currentPage, setCurrentPage] = useState<Page>('home')
  const [subPage, setSubPage] = useState<SubPage>(null)
  const [selectedCounter, setSelectedCounter] = useState<Counter | null>(null)
  const [selectedBag, setSelectedBag] = useState<Bag | null>(null)
  const [bags, setBags] = useState<Bag[]>(MOCK_BAGS)
  const [notifications, setNotifications] = useState<AppNotification[]>(MOCK_NOTIFICATIONS)
  const [counters] = useState<Counter[]>(MOCK_COUNTERS)
  const [waitlist, setWaitlist] = useState<WaitlistEntry[]>([])
  const [searchQuery, setSearchQuery] = useState('')

  // Dropoff flow state
  const [dropoffStep, setDropoffStep] = useState(0)
  const [dropoffItems, setDropoffItems] = useState<BagItem[]>([])
  const [newItemName, setNewItemName] = useState('')
  const [newItemDesc, setNewItemDesc] = useState('')
  const [selectedInsurance, setSelectedInsurance] = useState<'none' | 'basic' | 'standard' | 'premium'>('none')
  const [dropoffComplete, setDropoffComplete] = useState(false)
  const [dropoffBagId, setDropoffBagId] = useState('')

  // Rating state
  const [ratingStars, setRatingStars] = useState(0)
  const [ratingComment, setRatingComment] = useState('')
  const [ratingSubmitted, setRatingSubmitted] = useState(false)

  // Overflow dialog
  const [showOverflow, setShowOverflow] = useState(false)

  const unreadCount = notifications.filter(n => !n.read).length
  const activeBags = bags.filter(b => b.status === 'stored')

  // Geofence simulation
  useEffect(() => {
    if (activeBags.length > 0) {
      const timer = setTimeout(() => {
        const exists = notifications.some(n => n.id === 'geo-sim')
        if (!exists) {
          setNotifications(prev => [{
            id: 'geo-sim',
            title: 'Leaving the Mall?',
            message: "Don't forget your bag at " + activeBags[0].counterName + ", " + activeBags[0].counterLocation + "!",
            time: new Date(),
            type: 'geofence' as const,
            read: false,
          }, ...prev])
        }
      }, 120000)
      return () => clearTimeout(timer)
    }
  }, [activeBags, notifications])

  const navigateTo = useCallback((page: Page) => {
    setCurrentPage(page)
    setSubPage(null)
    setSelectedCounter(null)
    setSelectedBag(null)
  }, [])

  const openCounterDetail = useCallback((counter: Counter) => {
    setSelectedCounter(counter)
    setSubPage('counter-detail')
  }, [])

  const startDropoff = useCallback((counter: Counter) => {
    setSelectedCounter(counter)
    setDropoffStep(0)
    setDropoffItems([])
    setNewItemName('')
    setNewItemDesc('')
    setSelectedInsurance('none')
    setDropoffComplete(false)
    setDropoffBagId('')
    setSubPage('dropoff-flow')
  }, [])

  const addItem = useCallback(() => {
    if (newItemName.trim()) {
      setDropoffItems(prev => [...prev, { id: `item-${Date.now()}`, name: newItemName.trim(), description: newItemDesc.trim() }])
      setNewItemName('')
      setNewItemDesc('')
    }
  }, [newItemName, newItemDesc])

  const removeItem = useCallback((id: string) => {
    setDropoffItems(prev => prev.filter(i => i.id !== id))
  }, [])

  const completeDropoff = useCallback(() => {
    if (!selectedCounter) return
    const bagId = `BAG-${Math.floor(1000 + Math.random() * 9000)}`
    const sealNum = `SEAL-${Math.floor(1000 + Math.random() * 9000)}-${String.fromCharCode(65 + Math.floor(Math.random() * 26))}${String.fromCharCode(65 + Math.floor(Math.random() * 26))}`
    const newBag: Bag = {
      id: bagId,
      counterId: selectedCounter.id,
      counterName: selectedCounter.name,
      counterLocation: `${selectedCounter.location}, ${selectedCounter.floor}`,
      checkInTime: new Date(),
      estimatedPickup: new Date(Date.now() + 4 * 60 * 60 * 1000),
      status: 'stored',
      sealNumber: sealNum,
      sealIntact: true,
      items: dropoffItems,
      insuranceTier: selectedInsurance,
      qrCode: `${bagId}-QR-${Date.now()}`,
      rated: false,
    }
    setBags(prev => [newBag, ...prev])
    setDropoffBagId(bagId)
    setDropoffComplete(true)
    setNotifications(prev => [{
      id: `n-${Date.now()}`,
      title: 'Bag Checked In',
      message: `Your bag ${bagId} has been stored at ${selectedCounter.name}. Seal: ${sealNum}`,
      time: new Date(),
      type: 'info' as const,
      read: false,
    }, ...prev])
  }, [selectedCounter, dropoffItems, selectedInsurance])

  const joinWaitlist = useCallback((counter: Counter) => {
    const entry: WaitlistEntry = {
      id: `w-${Date.now()}`,
      counterId: counter.id,
      counterName: counter.name,
      position: Math.floor(1 + Math.random() * 5),
      estimatedWait: `${Math.floor(10 + Math.random() * 30)} min`,
      joinedAt: new Date(),
    }
    setWaitlist(prev => [...prev, entry])
    setNotifications(prev => [{
      id: `n-${Date.now()}`,
      title: 'Waitlist Joined',
      message: `You are #${entry.position} in line for ${counter.name}. Est. wait: ${entry.estimatedWait}`,
      time: new Date(),
      type: 'waitlist' as const,
      read: false,
    }, ...prev])
  }, [])

  const leaveWaitlist = useCallback((id: string) => {
    setWaitlist(prev => prev.filter(w => w.id !== id))
  }, [])

  const submitRating = useCallback(() => {
    if (selectedBag && ratingStars > 0) {
      setBags(prev => prev.map(b => b.id === selectedBag.id ? { ...b, rated: true } : b))
      setRatingSubmitted(true)
      setNotifications(prev => [{
        id: `n-${Date.now()}`,
        title: 'Feedback Submitted',
        message: `Thank you for rating your experience at ${selectedBag.counterName}!`,
        time: new Date(),
        type: 'info' as const,
        read: false,
      }, ...prev])
    }
  }, [selectedBag, ratingStars])

  const markAllRead = useCallback(() => {
    setNotifications(prev => prev.map(n => ({ ...n, read: true })))
  }, [])

  const filteredCounters = counters.filter(c =>
    c.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    c.location.toLowerCase().includes(searchQuery.toLowerCase()) ||
    c.floor.toLowerCase().includes(searchQuery.toLowerCase())
  )

  // ==================== RENDER FUNCTIONS ====================

  const renderHeader = (title: string, showBack?: boolean) => (
    <div className="sticky top-0 z-30 bg-indigo-600 text-white px-4 py-3 flex items-center gap-3 shadow-md">
      {showBack && (
        <button onClick={() => setSubPage(null)} className="p-1 rounded-lg hover:bg-indigo-500 transition-colors">
          <ArrowLeft size={22} />
        </button>
      )}
      <h1 className="text-lg font-bold flex-1">{title}</h1>
      {currentPage === 'home' && !subPage && (
        <div className="flex items-center gap-2">
          <button onClick={() => navigateTo('notifications')} className="relative p-1.5 rounded-lg hover:bg-indigo-500 transition-colors">
            <Bell size={20} />
            {unreadCount > 0 && (
              <span className="absolute -top-0.5 -right-0.5 bg-red-500 text-white text-xs rounded-full w-4 h-4 flex items-center justify-center font-bold">{unreadCount}</span>
            )}
          </button>
        </div>
      )}
    </div>
  )

  const renderBottomNav = () => (
    <div className="fixed bottom-0 left-0 right-0 z-40 bg-white border-t border-gray-200 px-2 py-1 flex justify-around items-center shadow-lg max-w-md mx-auto">
      {[
        { page: 'home' as Page, icon: Home, label: 'Home' },
        { page: 'bags' as Page, icon: Package, label: 'My Bags', badge: activeBags.length },
        { page: 'notifications' as Page, icon: Bell, label: 'Alerts', badge: unreadCount },
        { page: 'profile' as Page, icon: User, label: 'Profile' },
      ].map(({ page, icon: Icon, label, badge }) => (
        <button
          key={page}
          onClick={() => navigateTo(page)}
          className={`flex flex-col items-center py-1.5 px-3 rounded-xl transition-colors ${
            currentPage === page && !subPage ? 'text-indigo-600' : 'text-gray-400 hover:text-gray-600'
          }`}
        >
          <div className="relative">
            <Icon size={22} />
            {badge && badge > 0 ? (
              <span className="absolute -top-1.5 -right-2.5 bg-red-500 text-white text-xs rounded-full w-4 h-4 flex items-center justify-center font-bold">{badge}</span>
            ) : null}
          </div>
          <span className="text-xs mt-0.5 font-medium">{label}</span>
        </button>
      ))}
    </div>
  )

  const renderCounterCard = (counter: Counter) => {
    const isFull = counter.availableSlots === 0
    const isOnWaitlist = waitlist.some(w => w.counterId === counter.id)
    return (
      <Card key={counter.id} className="overflow-hidden border border-gray-100 shadow-sm hover:shadow-md transition-shadow">
        <div className="relative h-32 bg-gradient-to-br from-indigo-100 to-blue-50 flex items-center justify-center overflow-hidden">
          <Luggage size={48} className="text-indigo-300" />
          <div className="absolute top-2 right-2">
            <Badge variant={getAvailabilityBadge(counter.availableSlots, counter.totalSlots)} className="text-xs font-semibold">
              {isFull ? 'FULL' : `${counter.availableSlots} slots open`}
            </Badge>
          </div>
          <div className="absolute bottom-0 left-0 right-0 h-1.5">
            <div className={`h-full ${getAvailabilityColor(counter.availableSlots, counter.totalSlots)} transition-all`}
              style={{ width: `${(counter.availableSlots / counter.totalSlots) * 100}%` }} />
          </div>
        </div>
        <CardContent className="p-3">
          <div className="flex items-start justify-between mb-1.5">
            <div>
              <h3 className="font-bold text-gray-900">{counter.name}</h3>
              <div className="flex items-center gap-1 text-gray-500 text-sm">
                <MapPin size={13} />
                <span>{counter.location}, {counter.floor}</span>
              </div>
            </div>
          </div>
          <div className="flex items-center gap-3 text-xs text-gray-500 mb-3">
            <span className="flex items-center gap-1"><Navigation size={12} />{counter.distance}</span>
            <span className="flex items-center gap-1"><Clock size={12} />{counter.hours}</span>
          </div>
          <div className="flex items-center gap-2 text-xs text-gray-500 mb-3">
            <span className="flex items-center gap-1"><DollarSign size={12} />P{counter.pricePerHour}/hr</span>
            <span className="text-gray-300">|</span>
            <span>{counter.availableSlots}/{counter.totalSlots} slots</span>
          </div>
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              className="flex-1 text-xs"
              onClick={() => openCounterDetail(counter)}
            >
              Details
            </Button>
            {isFull ? (
              isOnWaitlist ? (
                <Button size="sm" className="flex-1 text-xs bg-amber-500 hover:bg-amber-600" disabled>
                  <Clock size={14} className="mr-1" /> On Waitlist
                </Button>
              ) : (
                <Button
                  size="sm"
                  className="flex-1 text-xs bg-amber-500 hover:bg-amber-600"
                  onClick={() => {
                    joinWaitlist(counter)
                    setSelectedCounter(counter)
                    setShowOverflow(true)
                  }}
                >
                  <List size={14} className="mr-1" /> Join Waitlist
                </Button>
              )
            ) : (
              <Button
                size="sm"
                className="flex-1 text-xs bg-indigo-600 hover:bg-indigo-700"
                onClick={() => startDropoff(counter)}
              >
                <QrCode size={14} className="mr-1" /> Drop Off
              </Button>
            )}
          </div>
        </CardContent>
      </Card>
    )
  }

  // ==================== PAGE: HOME ====================

  const renderHome = () => (
    <div className="pb-20">
      {renderHeader('BagSafe')}
      <div className="bg-gradient-to-r from-indigo-600 to-blue-500 text-white px-4 py-5">
        <p className="text-indigo-100 text-sm">Welcome back,</p>
        <h2 className="text-xl font-bold mb-1">Maria!</h2>
        {activeBags.length > 0 && (
          <button className="w-full bg-white/20 rounded-xl p-3 mt-2 flex items-center gap-3 text-left" onClick={() => navigateTo('bags')}>
            <Package size={20} />
            <div className="flex-1">
              <p className="text-sm font-medium">{activeBags.length} active bag{activeBags.length > 1 ? 's' : ''}</p>
              <p className="text-xs text-indigo-100">{activeBags[0].counterName} - {activeBags[0].counterLocation}</p>
            </div>
            <ChevronRight size={18} />
          </button>
        )}
      </div>

      <div className="px-4 py-4">
        <div className="grid grid-cols-4 gap-3 mb-5">
          {[
            { icon: ScanLine, label: 'Scan QR', color: 'bg-indigo-50 text-indigo-600', action: () => navigateTo('bags') },
            { icon: List, label: 'Waitlist', color: 'bg-amber-50 text-amber-600', action: () => { setSubPage('waitlist') } },
            { icon: MapPin, label: 'Find Counter', color: 'bg-emerald-50 text-emerald-600', action: () => { const el = document.getElementById('counters-section'); el?.scrollIntoView({ behavior: 'smooth' }) } },
            { icon: Shield, label: 'Insurance', color: 'bg-purple-50 text-purple-600', action: () => {} },
          ].map(({ icon: Icon, label, color, action }) => (
            <button key={label} onClick={action} className="flex flex-col items-center gap-1.5">
              <div className={`w-12 h-12 rounded-2xl flex items-center justify-center ${color}`}>
                <Icon size={22} />
              </div>
              <span className="text-xs text-gray-600 font-medium">{label}</span>
            </button>
          ))}
        </div>
      </div>

      {waitlist.length > 0 && (
        <div className="px-4 mb-4">
          <Card className="border-amber-200 bg-amber-50">
            <CardContent className="p-3 flex items-center gap-3">
              <Timer size={20} className="text-amber-600" />
              <div className="flex-1">
                <p className="text-sm font-semibold text-amber-800">Waitlist Active</p>
                <p className="text-xs text-amber-600">{waitlist[0].counterName} - Position #{waitlist[0].position}</p>
              </div>
              <Button variant="outline" size="sm" className="text-xs border-amber-300 text-amber-700" onClick={() => setSubPage('waitlist')}>
                View
              </Button>
            </CardContent>
          </Card>
        </div>
      )}

      <div id="counters-section" className="px-4">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-lg font-bold text-gray-900">Baggage Counters</h2>
          <Badge variant="secondary" className="text-xs">
            {counters.reduce((acc, c) => acc + c.availableSlots, 0)} total slots
          </Badge>
        </div>

        <div className="relative mb-3">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            placeholder="Search counters..."
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-4 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-300 focus:border-indigo-400 bg-gray-50"
          />
        </div>

        <div className="flex gap-3 mb-3 text-xs text-gray-500">
          <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />Available</span>
          <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-full bg-amber-500" />Few Left</span>
          <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-full bg-red-500" />Full</span>
        </div>

        <div className="grid grid-cols-1 gap-3">
          {filteredCounters.map(renderCounterCard)}
        </div>

        {filteredCounters.length === 0 && (
          <div className="text-center py-8 text-gray-400">
            <Search size={32} className="mx-auto mb-2" />
            <p className="text-sm">No counters found</p>
          </div>
        )}
      </div>
    </div>
  )

  // ==================== PAGE: MY BAGS ====================

  const renderBags = () => (
    <div className="pb-20">
      {renderHeader('My Bags')}
      <div className="px-4 py-4">
        <Tabs defaultValue="active" className="w-full">
          <TabsList className="grid w-full grid-cols-2 mb-4">
            <TabsTrigger value="active" className="text-sm">Active ({activeBags.length})</TabsTrigger>
            <TabsTrigger value="history" className="text-sm">History ({bags.filter(b => b.status === 'collected').length})</TabsTrigger>
          </TabsList>
          <TabsContent value="active" className="space-y-3">
            {activeBags.length === 0 ? (
              <div className="text-center py-12 text-gray-400">
                <Package size={48} className="mx-auto mb-3 text-gray-300" />
                <p className="font-medium mb-1">No active bags</p>
                <p className="text-sm mb-4">Drop off your bags at any counter</p>
                <Button className="bg-indigo-600 hover:bg-indigo-700" onClick={() => navigateTo('home')}>
                  Find a Counter
                </Button>
              </div>
            ) : (
              activeBags.map(bag => (
                <Card key={bag.id} className="border border-gray-100 shadow-sm cursor-pointer" onClick={() => { setSelectedBag(bag); setSubPage('bag-detail') }}>
                  <CardContent className="p-4">
                    <div className="flex items-start justify-between mb-2">
                      <div>
                        <div className="flex items-center gap-2 mb-1">
                          <h3 className="font-bold text-gray-900">{bag.id}</h3>
                          <Badge className="bg-emerald-100 text-emerald-700 text-xs">Stored</Badge>
                        </div>
                        <p className="text-sm text-gray-500">{bag.counterName} - {bag.counterLocation}</p>
                      </div>
                      <ChevronRight size={20} className="text-gray-400 mt-1" />
                    </div>
                    <Separator className="my-2" />
                    <div className="flex items-center gap-4 text-xs text-gray-500">
                      <span className="flex items-center gap-1"><Clock size={12} />{formatTime(bag.checkInTime)}</span>
                      <span className="flex items-center gap-1"><Lock size={12} />{bag.sealNumber}</span>
                      <span className="flex items-center gap-1"><Shield size={12} />{bag.insuranceTier !== 'none' ? 'Insured' : 'No insurance'}</span>
                    </div>
                    <div className="mt-3 bg-gray-50 rounded-lg p-3 flex items-center gap-3">
                      <div className="w-12 h-12 bg-white rounded border border-gray-200 flex items-center justify-center">
                        <QrCode size={28} className="text-gray-700" />
                      </div>
                      <div className="flex-1">
                        <p className="text-xs font-medium text-gray-700">Digital Claim Ticket</p>
                        <p className="text-xs text-gray-500">Show this QR code to pick up your bag</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))
            )}
          </TabsContent>
          <TabsContent value="history" className="space-y-3">
            {bags.filter(b => b.status === 'collected').map(bag => (
              <Card key={bag.id} className="border border-gray-100 shadow-sm opacity-80">
                <CardContent className="p-4">
                  <div className="flex items-start justify-between mb-2">
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <h3 className="font-bold text-gray-700">{bag.id}</h3>
                        <Badge variant="secondary" className="text-xs">Collected</Badge>
                      </div>
                      <p className="text-sm text-gray-500">{bag.counterName}</p>
                    </div>
                    {!bag.rated && (
                      <Button size="sm" variant="outline" className="text-xs text-indigo-600 border-indigo-200" onClick={(e) => {
                        e.stopPropagation()
                        setSelectedBag(bag)
                        setRatingStars(0)
                        setRatingComment('')
                        setRatingSubmitted(false)
                        setSubPage('rating')
                      }}>
                        <Star size={14} className="mr-1" /> Rate
                      </Button>
                    )}
                  </div>
                  <div className="flex items-center gap-4 text-xs text-gray-500">
                    <span>{formatDate(bag.checkInTime)}</span>
                    {bag.rated && <span className="flex items-center gap-1 text-amber-500"><Star size={12} fill="currentColor" />Rated</span>}
                  </div>
                </CardContent>
              </Card>
            ))}
          </TabsContent>
        </Tabs>
      </div>
    </div>
  )

  // ==================== PAGE: NOTIFICATIONS ====================

  const renderNotifications = () => (
    <div className="pb-20">
      {renderHeader('Notifications')}
      <div className="px-4 py-3">
        {unreadCount > 0 && (
          <div className="flex justify-end mb-2">
            <Button variant="ghost" size="sm" className="text-xs text-indigo-600" onClick={markAllRead}>
              Mark all read
            </Button>
          </div>
        )}
        {notifications.length === 0 ? (
          <div className="text-center py-12 text-gray-400">
            <Bell size={48} className="mx-auto mb-3 text-gray-300" />
            <p className="font-medium">No notifications yet</p>
          </div>
        ) : (
          <div className="space-y-2">
            {notifications.map(notif => {
              const iconMap = {
                reminder: <Clock size={18} className="text-blue-500" />,
                alert: <AlertTriangle size={18} className="text-amber-500" />,
                geofence: <Navigation size={18} className="text-red-500" />,
                waitlist: <List size={18} className="text-purple-500" />,
                info: <CheckCircle size={18} className="text-emerald-500" />,
              }
              return (
                <Card key={notif.id} className={`border transition-colors ${!notif.read ? 'bg-indigo-50/50 border-indigo-100' : 'border-gray-100'}`}>
                  <CardContent className="p-3 flex items-start gap-3">
                    <div className="mt-0.5">{iconMap[notif.type]}</div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <h4 className="font-semibold text-sm text-gray-900 truncate">{notif.title}</h4>
                        {!notif.read && <span className="w-2 h-2 rounded-full bg-indigo-500 flex-shrink-0" />}
                      </div>
                      <p className="text-xs text-gray-600 mt-0.5">{notif.message}</p>
                      <p className="text-xs text-gray-400 mt-1">{timeAgo(notif.time)}</p>
                    </div>
                  </CardContent>
                </Card>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )

  // ==================== PAGE: PROFILE ====================

  const renderProfile = () => (
    <div className="pb-20">
      {renderHeader('Profile')}
      <div className="px-4 py-6">
        <div className="flex items-center gap-4 mb-6">
          <div className="w-16 h-16 rounded-full bg-indigo-100 flex items-center justify-center">
            <User size={32} className="text-indigo-600" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-gray-900">Maria Santos</h2>
            <p className="text-sm text-gray-500">maria.santos@email.com</p>
            <p className="text-xs text-gray-400">Member since Jan 2026</p>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-3 mb-6">
          {[
            { label: 'Total Bags', value: bags.length.toString(), icon: Package },
            { label: 'This Month', value: '3', icon: TrendingUp },
            { label: 'Avg Rating', value: '4.8', icon: Star },
          ].map(({ label, value, icon: Icon }) => (
            <Card key={label} className="border border-gray-100">
              <CardContent className="p-3 text-center">
                <Icon size={18} className="mx-auto text-indigo-400 mb-1" />
                <p className="text-lg font-bold text-gray-900">{value}</p>
                <p className="text-xs text-gray-500">{label}</p>
              </CardContent>
            </Card>
          ))}
        </div>

        <Separator className="my-4" />

        <div className="space-y-1">
          {[
            { icon: Clipboard, label: 'Bag History', desc: 'View all past transactions' },
            { icon: Shield, label: 'Insurance Claims', desc: 'Manage your claims' },
            { icon: Bell, label: 'Notification Settings', desc: 'Customize alerts' },
            { icon: MapPin, label: 'Geofence Settings', desc: 'Exit reminder preferences' },
            { icon: Lock, label: 'Security', desc: 'Password & verification' },
            { icon: MessageSquare, label: 'Help & Support', desc: 'Contact us' },
            { icon: FileText, label: 'Terms & Privacy', desc: 'Legal information' },
          ].map(({ icon: Icon, label, desc }) => (
            <button key={label} className="w-full flex items-center gap-3 p-3 rounded-xl hover:bg-gray-50 transition-colors text-left">
              <div className="w-10 h-10 rounded-xl bg-gray-100 flex items-center justify-center">
                <Icon size={18} className="text-gray-600" />
              </div>
              <div className="flex-1">
                <p className="text-sm font-medium text-gray-900">{label}</p>
                <p className="text-xs text-gray-500">{desc}</p>
              </div>
              <ChevronRight size={16} className="text-gray-400" />
            </button>
          ))}
        </div>

        <Separator className="my-4" />
        <Button variant="outline" className="w-full text-red-500 border-red-200 hover:bg-red-50">
          Sign Out
        </Button>
      </div>
    </div>
  )

  // ==================== SUB PAGE: COUNTER DETAIL ====================

  const renderCounterDetail = () => {
    if (!selectedCounter) return null
    const isFull = selectedCounter.availableSlots === 0
    const isOnWaitlist = waitlist.some(w => w.counterId === selectedCounter.id)
    return (
      <div className="pb-20">
        {renderHeader(selectedCounter.name, true)}
        <div className="relative h-44 bg-gradient-to-br from-indigo-200 to-blue-100 flex items-center justify-center">
          <Luggage size={64} className="text-indigo-300" />
        </div>
        <div className="px-4 py-4">
          <div className="flex items-center gap-2 mb-1">
            <h2 className="text-xl font-bold text-gray-900">{selectedCounter.name}</h2>
            <Badge variant={getAvailabilityBadge(selectedCounter.availableSlots, selectedCounter.totalSlots)}>
              {isFull ? 'FULL' : `${selectedCounter.availableSlots} open`}
            </Badge>
          </div>
          <p className="text-sm text-gray-500 flex items-center gap-1 mb-4">
            <MapPin size={14} />{selectedCounter.location}, {selectedCounter.floor}
          </p>

          <div className="mb-4">
            <div className="flex justify-between text-xs text-gray-500 mb-1">
              <span>Capacity</span>
              <span>{selectedCounter.availableSlots}/{selectedCounter.totalSlots} available</span>
            </div>
            <Progress value={(selectedCounter.availableSlots / selectedCounter.totalSlots) * 100} className="h-3" />
          </div>

          <div className="grid grid-cols-2 gap-3 mb-4">
            <Card className="border border-gray-100">
              <CardContent className="p-3 flex items-center gap-2">
                <Clock size={18} className="text-indigo-500" />
                <div>
                  <p className="text-xs text-gray-500">Hours</p>
                  <p className="text-sm font-medium">{selectedCounter.hours}</p>
                </div>
              </CardContent>
            </Card>
            <Card className="border border-gray-100">
              <CardContent className="p-3 flex items-center gap-2">
                <DollarSign size={18} className="text-emerald-500" />
                <div>
                  <p className="text-xs text-gray-500">Rate</p>
                  <p className="text-sm font-medium">P{selectedCounter.pricePerHour}/hour</p>
                </div>
              </CardContent>
            </Card>
            <Card className="border border-gray-100">
              <CardContent className="p-3 flex items-center gap-2">
                <Navigation size={18} className="text-blue-500" />
                <div>
                  <p className="text-xs text-gray-500">Distance</p>
                  <p className="text-sm font-medium">{selectedCounter.distance}</p>
                </div>
              </CardContent>
            </Card>
            <Card className="border border-gray-100">
              <CardContent className="p-3 flex items-center gap-2">
                <Shield size={18} className="text-purple-500" />
                <div>
                  <p className="text-xs text-gray-500">Security</p>
                  <p className="text-sm font-medium">CCTV Monitored</p>
                </div>
              </CardContent>
            </Card>
          </div>

          <h3 className="font-semibold text-gray-900 mb-2">Services</h3>
          <div className="flex flex-wrap gap-2 mb-6">
            {['QR Drop-off', 'Tamper Seal', 'Insurance', 'Photo Check-in', 'Inventory Log'].map(s => (
              <Badge key={s} variant="secondary" className="text-xs">{s}</Badge>
            ))}
          </div>

          <div className="space-y-2">
            {isFull ? (
              <>
                {isOnWaitlist ? (
                  <Button className="w-full bg-amber-500" disabled>
                    <Clock size={18} className="mr-2" /> Already on Waitlist
                  </Button>
                ) : (
                  <Button
                    className="w-full bg-amber-500 hover:bg-amber-600"
                    onClick={() => {
                      joinWaitlist(selectedCounter)
                      setShowOverflow(true)
                    }}
                  >
                    <List size={18} className="mr-2" /> Join Waitlist
                  </Button>
                )}
                <Button
                  variant="outline"
                  className="w-full"
                  onClick={() => {
                    setShowOverflow(true)
                  }}
                >
                  <Navigation size={18} className="mr-2" /> Find Nearby Counter
                </Button>
              </>
            ) : (
              <Button
                className="w-full bg-indigo-600 hover:bg-indigo-700"
                onClick={() => startDropoff(selectedCounter)}
              >
                <QrCode size={18} className="mr-2" /> Express Drop Off
              </Button>
            )}
          </div>
        </div>
      </div>
    )
  }

  // ==================== SUB PAGE: DROP-OFF FLOW ====================

  const renderDropoffFlow = () => {
    if (!selectedCounter) return null
    const steps = ['Details', 'Inventory', 'Insurance', 'Confirm']

    if (dropoffComplete) {
      return (
        <div className="pb-20">
          {renderHeader('Drop-off Complete', false)}
          <div className="px-4 py-8 text-center">
            <div className="w-20 h-20 rounded-full bg-emerald-100 flex items-center justify-center mx-auto mb-4">
              <CheckCircle size={40} className="text-emerald-600" />
            </div>
            <h2 className="text-xl font-bold text-gray-900 mb-1">Bag Checked In!</h2>
            <p className="text-sm text-gray-500 mb-6">Your bag is safely stored at {selectedCounter.name}</p>

            <Card className="border-2 border-indigo-200 mb-4">
              <CardHeader className="pb-2">
                <CardTitle className="text-base">Digital Claim Ticket</CardTitle>
                <CardDescription>Show this QR code to pick up your bag</CardDescription>
              </CardHeader>
              <CardContent className="pb-4">
                <div className="bg-white rounded-xl p-4 inline-block border border-gray-100 mb-3"
                  dangerouslySetInnerHTML={{ __html: generateQRSVG(dropoffBagId, 180) }} />
                <p className="text-lg font-bold font-mono text-indigo-600">{dropoffBagId}</p>
                <div className="mt-3 space-y-1 text-sm text-gray-600">
                  <p><span className="text-gray-400">Counter:</span> {selectedCounter.name}</p>
                  <p><span className="text-gray-400">Location:</span> {selectedCounter.location}, {selectedCounter.floor}</p>
                  <p><span className="text-gray-400">Checked in:</span> {formatTime(new Date())}</p>
                  <p><span className="text-gray-400">Seal:</span> {bags.find(b => b.id === dropoffBagId)?.sealNumber}</p>
                </div>
              </CardContent>
            </Card>

            <div className="space-y-2">
              <Button className="w-full bg-indigo-600 hover:bg-indigo-700" onClick={() => navigateTo('bags')}>
                <Package size={18} className="mr-2" /> View My Bags
              </Button>
              <Button variant="outline" className="w-full" onClick={() => navigateTo('home')}>
                Back to Home
              </Button>
            </div>
          </div>
        </div>
      )
    }

    return (
      <div className="pb-20">
        {renderHeader('Express Drop-off', true)}
        <div className="px-4 py-4">
          <div className="flex items-center justify-between mb-6">
            {steps.map((step, i) => (
              <div key={step} className="flex items-center">
                <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold ${
                  i <= dropoffStep ? 'bg-indigo-600 text-white' : 'bg-gray-200 text-gray-400'
                }`}>
                  {i < dropoffStep ? <CheckCircle size={16} /> : i + 1}
                </div>
                <span className={`ml-1.5 text-xs hidden sm:inline ${i <= dropoffStep ? 'text-indigo-600 font-medium' : 'text-gray-400'}`}>{step}</span>
                {i < steps.length - 1 && <div className={`w-8 sm:w-12 h-0.5 mx-1.5 ${i < dropoffStep ? 'bg-indigo-600' : 'bg-gray-200'}`} />}
              </div>
            ))}
          </div>

          {dropoffStep === 0 && (
            <div>
              <Card className="border border-gray-100 mb-4">
                <CardContent className="p-4">
                  <h3 className="font-semibold text-gray-900 mb-3">Drop-off Location</h3>
                  <div className="flex items-center gap-3 mb-3">
                    <div className="w-12 h-12 bg-indigo-100 rounded-xl flex items-center justify-center">
                      <MapPin size={20} className="text-indigo-600" />
                    </div>
                    <div>
                      <p className="font-medium text-gray-900">{selectedCounter.name}</p>
                      <p className="text-sm text-gray-500">{selectedCounter.location}, {selectedCounter.floor}</p>
                    </div>
                  </div>
                  <Separator className="my-3" />
                  <div className="grid grid-cols-2 gap-3 text-sm">
                    <div><span className="text-gray-400">Rate:</span> <span className="font-medium">P{selectedCounter.pricePerHour}/hr</span></div>
                    <div><span className="text-gray-400">Available:</span> <span className="font-medium">{selectedCounter.availableSlots} slots</span></div>
                  </div>
                </CardContent>
              </Card>

              <Card className="border border-gray-100 mb-4">
                <CardContent className="p-4">
                  <h3 className="font-semibold text-gray-900 mb-3">Bag Details</h3>
                  <div className="space-y-3">
                    <div>
                      <label className="text-sm text-gray-500 mb-1 block">Number of Bags</label>
                      <div className="flex items-center gap-3">
                        <Button variant="outline" size="sm" className="w-9 h-9 p-0">1</Button>
                        <span className="text-sm text-gray-400">(one claim ticket per bag)</span>
                      </div>
                    </div>
                    <div>
                      <label className="text-sm text-gray-500 mb-1 block">Estimated Pickup</label>
                      <div className="flex gap-2">
                        {['2 hrs', '4 hrs', '6 hrs', '8 hrs'].map(t => (
                          <Badge key={t} variant="secondary" className="cursor-pointer hover:bg-indigo-100 text-xs py-1 px-2.5">{t}</Badge>
                        ))}
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Button className="w-full bg-indigo-600 hover:bg-indigo-700" onClick={() => setDropoffStep(1)}>
                Next: Inventory Checklist <ChevronRight size={18} className="ml-1" />
              </Button>
            </div>
          )}

          {dropoffStep === 1 && (
            <div>
              <Card className="border border-gray-100 mb-4">
                <CardContent className="p-4">
                  <div className="flex items-center gap-2 mb-1">
                    <Clipboard size={18} className="text-indigo-600" />
                    <h3 className="font-semibold text-gray-900">Inventory Checklist</h3>
                  </div>
                  <p className="text-xs text-gray-500 mb-4">List valuable items for your protection. Both parties confirm at pickup.</p>

                  <div className="bg-gray-50 rounded-xl p-3 mb-3">
                    <input
                      type="text"
                      placeholder="Item name (e.g., Laptop)"
                      value={newItemName}
                      onChange={e => setNewItemName(e.target.value)}
                      className="w-full mb-2 px-3 py-2 rounded-lg border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-300"
                    />
                    <input
                      type="text"
                      placeholder="Description (e.g., MacBook Air, Silver)"
                      value={newItemDesc}
                      onChange={e => setNewItemDesc(e.target.value)}
                      className="w-full mb-2 px-3 py-2 rounded-lg border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-300"
                    />
                    <div className="flex gap-2">
                      <Button size="sm" className="bg-indigo-600 hover:bg-indigo-700 text-xs" onClick={addItem} disabled={!newItemName.trim()}>
                        <Plus size={14} className="mr-1" /> Add Item
                      </Button>
                      <Button size="sm" variant="outline" className="text-xs">
                        <Camera size={14} className="mr-1" /> Take Photo
                      </Button>
                    </div>
                  </div>

                  {dropoffItems.length > 0 ? (
                    <div className="space-y-2">
                      {dropoffItems.map((item, idx) => (
                        <div key={item.id} className="flex items-center gap-3 p-2.5 bg-white rounded-lg border border-gray-100">
                          <span className="w-6 h-6 rounded-full bg-indigo-100 text-indigo-600 text-xs flex items-center justify-center font-bold">{idx + 1}</span>
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium text-gray-900 truncate">{item.name}</p>
                            {item.description && <p className="text-xs text-gray-500 truncate">{item.description}</p>}
                          </div>
                          <button onClick={() => removeItem(item.id)} className="text-gray-400 hover:text-red-500">
                            <XCircle size={18} />
                          </button>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="text-center py-4 text-gray-400">
                      <FileText size={24} className="mx-auto mb-1" />
                      <p className="text-xs">No items added yet (optional)</p>
                    </div>
                  )}
                </CardContent>
              </Card>

              <div className="flex gap-2">
                <Button variant="outline" className="flex-1" onClick={() => setDropoffStep(0)}>
                  <ArrowLeft size={16} className="mr-1" /> Back
                </Button>
                <Button className="flex-1 bg-indigo-600 hover:bg-indigo-700" onClick={() => setDropoffStep(2)}>
                  Next: Insurance <ChevronRight size={16} className="ml-1" />
                </Button>
              </div>
            </div>
          )}

          {dropoffStep === 2 && (
            <div>
              <Card className="border border-gray-100 mb-4">
                <CardContent className="p-4">
                  <div className="flex items-center gap-2 mb-1">
                    <ShieldCheck size={18} className="text-purple-600" />
                    <h3 className="font-semibold text-gray-900">Insurance Coverage</h3>
                  </div>
                  <p className="text-xs text-gray-500 mb-4">Protect your valuables with optional insurance coverage.</p>

                  <div className="space-y-2.5">
                    {[
                      { tier: 'none' as const, name: 'No Insurance', price: 'Free', coverage: 'No coverage', color: 'border-gray-200' },
                      { tier: 'basic' as const, name: 'Basic', price: 'Free', coverage: 'Up to P1,000', color: 'border-emerald-200' },
                      { tier: 'standard' as const, name: 'Standard', price: 'P50', coverage: 'Up to P5,000', color: 'border-blue-200' },
                      { tier: 'premium' as const, name: 'Premium', price: 'P150', coverage: 'Up to P20,000', color: 'border-purple-200' },
                    ].map(({ tier, name, price, coverage, color }) => (
                      <button
                        key={tier}
                        onClick={() => setSelectedInsurance(tier)}
                        className={`w-full p-3.5 rounded-xl border-2 text-left transition-all ${
                          selectedInsurance === tier ? `${color} ring-2 ring-indigo-400` : 'border-gray-100 hover:border-gray-200'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <div>
                            <p className="font-medium text-sm text-gray-900">{name}</p>
                            <p className="text-xs text-gray-500">{coverage}</p>
                          </div>
                          <div className="text-right">
                            <p className="font-bold text-sm text-gray-900">{price}</p>
                            {selectedInsurance === tier && <CheckCircle size={16} className="text-indigo-600 ml-auto mt-0.5" />}
                          </div>
                        </div>
                      </button>
                    ))}
                  </div>
                </CardContent>
              </Card>

              <div className="flex gap-2">
                <Button variant="outline" className="flex-1" onClick={() => setDropoffStep(1)}>
                  <ArrowLeft size={16} className="mr-1" /> Back
                </Button>
                <Button className="flex-1 bg-indigo-600 hover:bg-indigo-700" onClick={() => setDropoffStep(3)}>
                  Next: Confirm <ChevronRight size={16} className="ml-1" />
                </Button>
              </div>
            </div>
          )}

          {dropoffStep === 3 && (
            <div>
              <Card className="border border-gray-100 mb-4">
                <CardContent className="p-4">
                  <h3 className="font-semibold text-gray-900 mb-3">Confirm Drop-off</h3>

                  <div className="space-y-3 text-sm">
                    <div className="flex justify-between">
                      <span className="text-gray-500">Counter</span>
                      <span className="font-medium">{selectedCounter.name}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-500">Location</span>
                      <span className="font-medium">{selectedCounter.location}, {selectedCounter.floor}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-500">Rate</span>
                      <span className="font-medium">P{selectedCounter.pricePerHour}/hr</span>
                    </div>
                    <Separator />
                    <div className="flex justify-between">
                      <span className="text-gray-500">Items Listed</span>
                      <span className="font-medium">{dropoffItems.length} item{dropoffItems.length !== 1 ? 's' : ''}</span>
                    </div>
                    {dropoffItems.map(item => (
                      <div key={item.id} className="pl-4 text-xs text-gray-500">- {item.name}: {item.description}</div>
                    ))}
                    <Separator />
                    <div className="flex justify-between">
                      <span className="text-gray-500">Insurance</span>
                      <span className="font-medium capitalize">{selectedInsurance === 'none' ? 'None' : selectedInsurance}</span>
                    </div>
                    <Separator />
                    <div className="flex justify-between items-center">
                      <span className="text-gray-500">Tamper Seal</span>
                      <Badge className="bg-emerald-100 text-emerald-700 text-xs">
                        <Lock size={12} className="mr-1" /> Will be applied
                      </Badge>
                    </div>
                  </div>

                  <div className="mt-4 p-3 bg-amber-50 rounded-xl text-xs text-amber-700 flex items-start gap-2">
                    <AlertTriangle size={16} className="mt-0.5 flex-shrink-0" />
                    <p>A tamper-evident seal will be applied to your bag. The seal number will be recorded in your digital ticket. Any tampering will be flagged immediately.</p>
                  </div>
                </CardContent>
              </Card>

              <div className="flex gap-2">
                <Button variant="outline" className="flex-1" onClick={() => setDropoffStep(2)}>
                  <ArrowLeft size={16} className="mr-1" /> Back
                </Button>
                <Button className="flex-1 bg-emerald-600 hover:bg-emerald-700" onClick={completeDropoff}>
                  <CheckCircle size={18} className="mr-2" /> Confirm Drop-off
                </Button>
              </div>
            </div>
          )}
        </div>
      </div>
    )
  }

  // ==================== SUB PAGE: BAG DETAIL ====================

  const renderBagDetail = () => {
    if (!selectedBag) return null
    const storedHours = Math.floor((Date.now() - selectedBag.checkInTime.getTime()) / (1000 * 60 * 60))
    const storedMins = Math.floor(((Date.now() - selectedBag.checkInTime.getTime()) / (1000 * 60)) % 60)

    return (
      <div className="pb-20">
        {renderHeader(`Bag ${selectedBag.id}`, true)}
        <div className="px-4 py-4">
          <Card className="border-2 border-indigo-200 mb-4">
            <CardHeader className="pb-2 text-center">
              <CardTitle className="text-base">Digital Claim Ticket</CardTitle>
              <CardDescription>Present this QR code at the counter for pickup</CardDescription>
            </CardHeader>
            <CardContent className="text-center pb-4">
              <div className="inline-block bg-white rounded-xl p-3 border border-gray-100 mb-2"
                dangerouslySetInnerHTML={{ __html: generateQRSVG(selectedBag.qrCode, 160) }} />
              <p className="text-lg font-bold font-mono text-indigo-600">{selectedBag.id}</p>
            </CardContent>
          </Card>

          <Card className="border border-gray-100 mb-3">
            <CardContent className="p-4">
              <h3 className="font-semibold text-gray-900 mb-3">Status</h3>
              <div className="space-y-2.5">
                <div className="flex justify-between text-sm">
                  <span className="text-gray-500">Status</span>
                  <Badge className="bg-emerald-100 text-emerald-700 text-xs capitalize">{selectedBag.status}</Badge>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-gray-500">Counter</span>
                  <span className="font-medium">{selectedBag.counterName}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-gray-500">Location</span>
                  <span className="font-medium">{selectedBag.counterLocation}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-gray-500">Checked In</span>
                  <span className="font-medium">{formatDate(selectedBag.checkInTime)}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-gray-500">Duration</span>
                  <span className="font-medium">{storedHours}h {storedMins}m</span>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className={`border mb-3 ${selectedBag.sealIntact ? 'border-emerald-200 bg-emerald-50/30' : 'border-red-200 bg-red-50/30'}`}>
            <CardContent className="p-4">
              <div className="flex items-center gap-2 mb-2">
                <Lock size={18} className={selectedBag.sealIntact ? 'text-emerald-600' : 'text-red-600'} />
                <h3 className="font-semibold text-gray-900">Tamper-Evident Seal</h3>
              </div>
              <div className="flex items-center justify-between text-sm">
                <span className="font-mono text-gray-700">{selectedBag.sealNumber}</span>
                <Badge className={selectedBag.sealIntact ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-700'}>
                  {selectedBag.sealIntact ? (
                    <><CheckCircle size={12} className="mr-1" /> Intact</>
                  ) : (
                    <><AlertTriangle size={12} className="mr-1" /> Tampered</>
                  )}
                </Badge>
              </div>
            </CardContent>
          </Card>

          <Card className="border border-gray-100 mb-3">
            <CardContent className="p-4">
              <div className="flex items-center gap-2 mb-2">
                <Clipboard size={18} className="text-indigo-600" />
                <h3 className="font-semibold text-gray-900">Inventory Checklist</h3>
              </div>
              {selectedBag.items.length > 0 ? (
                <div className="space-y-2">
                  {selectedBag.items.map((item, idx) => (
                    <div key={item.id} className="flex items-center gap-2 p-2 bg-gray-50 rounded-lg">
                      <span className="w-5 h-5 rounded-full bg-indigo-100 text-indigo-600 text-xs flex items-center justify-center font-bold">{idx + 1}</span>
                      <div>
                        <p className="text-sm font-medium text-gray-900">{item.name}</p>
                        <p className="text-xs text-gray-500">{item.description}</p>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-gray-400">No items listed</p>
              )}
            </CardContent>
          </Card>

          <Card className="border border-gray-100 mb-4">
            <CardContent className="p-4">
              <div className="flex items-center gap-2 mb-2">
                <ShieldCheck size={18} className="text-purple-600" />
                <h3 className="font-semibold text-gray-900">Insurance</h3>
              </div>
              <div className="flex items-center justify-between text-sm">
                <span className="text-gray-500">Coverage</span>
                <span className="font-medium capitalize">
                  {selectedBag.insuranceTier === 'none' ? 'No coverage' :
                    selectedBag.insuranceTier === 'basic' ? 'Up to P1,000' :
                      selectedBag.insuranceTier === 'standard' ? 'Up to P5,000' : 'Up to P20,000'}
                </span>
              </div>
            </CardContent>
          </Card>

          {selectedBag.status === 'stored' && (
            <div className="space-y-2">
              <Button className="w-full bg-indigo-600 hover:bg-indigo-700">
                <QrCode size={18} className="mr-2" /> Show Pickup QR Code
              </Button>
              <Button variant="outline" className="w-full text-red-500 border-red-200 hover:bg-red-50">
                <AlertTriangle size={18} className="mr-2" /> Report Issue
              </Button>
            </div>
          )}
        </div>
      </div>
    )
  }

  // ==================== SUB PAGE: WAITLIST ====================

  const renderWaitlist = () => (
    <div className="pb-20">
      {renderHeader('Waitlist', true)}
      <div className="px-4 py-4">
        {waitlist.length === 0 ? (
          <div className="text-center py-12 text-gray-400">
            <List size={48} className="mx-auto mb-3 text-gray-300" />
            <p className="font-medium mb-1">No active waitlists</p>
            <p className="text-sm mb-4">Join a waitlist when a counter is full</p>
            <Button className="bg-indigo-600 hover:bg-indigo-700" onClick={() => navigateTo('home')}>
              View Counters
            </Button>
          </div>
        ) : (
          <div className="space-y-3">
            {waitlist.map(entry => (
              <Card key={entry.id} className="border border-amber-200 bg-amber-50/30">
                <CardContent className="p-4">
                  <div className="flex items-start justify-between mb-3">
                    <div>
                      <h3 className="font-bold text-gray-900">{entry.counterName}</h3>
                      <p className="text-xs text-gray-500">Joined {formatTime(entry.joinedAt)}</p>
                    </div>
                    <div className="text-right">
                      <div className="text-2xl font-bold text-amber-600">#{entry.position}</div>
                      <p className="text-xs text-gray-500">in queue</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 text-sm text-gray-600 mb-3">
                    <Timer size={14} className="text-amber-500" />
                    <span>Estimated wait: {entry.estimatedWait}</span>
                  </div>
                  <div className="flex gap-2">
                    <Button variant="outline" size="sm" className="flex-1 text-xs text-red-500 border-red-200 hover:bg-red-50" onClick={() => leaveWaitlist(entry.id)}>
                      Leave Waitlist
                    </Button>
                    <Button variant="outline" size="sm" className="flex-1 text-xs" onClick={() => {
                      const counter = counters.find(c => c.id === entry.counterId)
                      if (counter) {
                        setSelectedCounter(counter)
                        setShowOverflow(true)
                      }
                    }}>
                      <Navigation size={14} className="mr-1" /> Find Alternative
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}

            <div className="p-3 bg-blue-50 rounded-xl text-xs text-blue-700 flex items-start gap-2">
              <Bell size={14} className="mt-0.5 flex-shrink-0" />
              <p>You will receive a push notification when a slot opens up. You will have 10 minutes to check in before the slot is offered to the next person.</p>
            </div>
          </div>
        )}
      </div>
    </div>
  )

  // ==================== SUB PAGE: RATING ====================

  const renderRating = () => {
    if (!selectedBag) return null
    return (
      <div className="pb-20">
        {renderHeader('Rate Experience', true)}
        <div className="px-4 py-6">
          {ratingSubmitted ? (
            <div className="text-center py-8">
              <div className="w-20 h-20 rounded-full bg-emerald-100 flex items-center justify-center mx-auto mb-4">
                <CheckCircle size={40} className="text-emerald-600" />
              </div>
              <h2 className="text-xl font-bold text-gray-900 mb-1">Thank You!</h2>
              <p className="text-sm text-gray-500 mb-6">Your feedback helps us improve our service.</p>
              <Button className="bg-indigo-600 hover:bg-indigo-700" onClick={() => navigateTo('bags')}>
                Back to My Bags
              </Button>
            </div>
          ) : (
            <>
              <div className="text-center mb-6">
                <Package size={32} className="mx-auto text-indigo-400 mb-2" />
                <h2 className="text-lg font-bold text-gray-900">How was your experience?</h2>
                <p className="text-sm text-gray-500">{selectedBag.counterName} - {selectedBag.id}</p>
              </div>

              <div className="flex justify-center gap-3 mb-6">
                {[1, 2, 3, 4, 5].map(star => (
                  <button
                    key={star}
                    onClick={() => setRatingStars(star)}
                    className="transition-transform hover:scale-110"
                  >
                    <Star
                      size={36}
                      className={star <= ratingStars ? 'text-amber-400' : 'text-gray-300'}
                      fill={star <= ratingStars ? 'currentColor' : 'none'}
                    />
                  </button>
                ))}
              </div>

              {ratingStars > 0 && ratingStars <= 2 && (
                <div className="mb-4">
                  <p className="text-sm font-medium text-gray-700 mb-2">What went wrong?</p>
                  <div className="flex flex-wrap gap-2 mb-3">
                    {['Long wait', 'Rude staff', 'Missing items', 'Damaged seal', 'Other'].map(tag => (
                      <Badge key={tag} variant="outline" className="cursor-pointer hover:bg-red-50 hover:border-red-200 text-xs py-1 px-2.5">
                        {tag}
                      </Badge>
                    ))}
                  </div>
                </div>
              )}

              <div className="mb-6">
                <label className="text-sm font-medium text-gray-700 mb-1.5 block">Comments (optional)</label>
                <Textarea
                  value={ratingComment}
                  onChange={e => setRatingComment(e.target.value)}
                  placeholder="Share your experience..."
                  className="resize-none"
                  rows={4}
                />
              </div>

              <Button
                className="w-full bg-indigo-600 hover:bg-indigo-700"
                disabled={ratingStars === 0}
                onClick={submitRating}
              >
                Submit Rating
              </Button>
            </>
          )}
        </div>
      </div>
    )
  }

  // ==================== OVERFLOW ROUTING DIALOG ====================

  const renderOverflowDialog = () => {
    const availableCounters = counters
      .filter(c => c.availableSlots > 0)
      .sort((a, b) => parseInt(a.distance) - parseInt(b.distance))

    return (
      <Dialog open={showOverflow} onOpenChange={setShowOverflow}>
        <DialogContent className="max-w-sm mx-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Navigation size={18} className="text-indigo-600" />
              Nearby Available Counters
            </DialogTitle>
            <DialogDescription>
              {selectedCounter?.name} is full. Here are alternatives nearby:
            </DialogDescription>
          </DialogHeader>

          {availableCounters.length > 0 ? (
            <div className="space-y-2.5 max-h-64 overflow-y-auto">
              {availableCounters.map(counter => (
                <button
                  key={counter.id}
                  className="w-full p-3 rounded-xl border border-gray-200 hover:border-indigo-300 hover:bg-indigo-50/30 text-left transition-all"
                  onClick={() => {
                    setShowOverflow(false)
                    openCounterDetail(counter)
                  }}
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="font-medium text-sm text-gray-900">{counter.name}</p>
                      <p className="text-xs text-gray-500">{counter.location}, {counter.floor}</p>
                    </div>
                    <div className="text-right">
                      <Badge variant="default" className="text-xs mb-0.5">{counter.availableSlots} open</Badge>
                      <p className="text-xs text-gray-400">{counter.distance}</p>
                    </div>
                  </div>
                </button>
              ))}
            </div>
          ) : (
            <div className="text-center py-4 text-gray-400">
              <XCircle size={24} className="mx-auto mb-1" />
              <p className="text-sm">All counters are currently full</p>
            </div>
          )}

          <DialogFooter>
            <Button variant="outline" className="w-full" onClick={() => setShowOverflow(false)}>Close</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    )
  }

  // ==================== MAIN RENDER ====================

  return (
    <div className="min-h-screen bg-gray-50 max-w-md mx-auto relative overflow-x-hidden" style={{ fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, sans-serif" }}>
      {subPage === 'counter-detail' && renderCounterDetail()}
      {subPage === 'dropoff-flow' && renderDropoffFlow()}
      {subPage === 'bag-detail' && renderBagDetail()}
      {subPage === 'waitlist' && renderWaitlist()}
      {subPage === 'rating' && renderRating()}

      {!subPage && currentPage === 'home' && renderHome()}
      {!subPage && currentPage === 'bags' && renderBags()}
      {!subPage && currentPage === 'notifications' && renderNotifications()}
      {!subPage && currentPage === 'profile' && renderProfile()}

      {renderBottomNav()}
      {renderOverflowDialog()}
    </div>
  )
}

export default App
