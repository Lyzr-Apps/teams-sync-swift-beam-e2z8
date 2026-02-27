'use client'

import React, { useState, useEffect, useRef, useCallback } from 'react'
import { callAIAgent } from '@/lib/aiAgent'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter, DialogTrigger } from '@/components/ui/dialog'
import { Label } from '@/components/ui/label'
import { Separator } from '@/components/ui/separator'
import { Switch } from '@/components/ui/switch'

import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import {
  HiOutlineChatBubbleLeftRight,
  HiOutlineUserGroup,
  HiOutlineSquares2X2,
  HiOutlineVideoCamera,
  HiOutlinePaperAirplane,
  HiOutlinePlusCircle,
  HiOutlineUsers,
  HiOutlineCalendarDays,
  HiOutlineChevronDown,
  HiOutlineCommandLine,
  HiOutlineBolt,
  HiOutlineCheckCircle,
  HiOutlineExclamationCircle,
  HiOutlineInformationCircle,
  HiOutlineArrowPath,
  HiOutlineHashtag,
  HiOutlineEnvelope,
  HiOutlineGlobeAlt,
  HiOutlineLockClosed,
  HiOutlineBuildingOffice,
} from 'react-icons/hi2'
import { FiSend, FiMenu, FiX, FiChevronLeft } from 'react-icons/fi'
import { BiBot } from 'react-icons/bi'

// ==================== CONSTANTS ====================
const MANAGER_AGENT_ID = '69a1bee23ab18859fbddcd1a'

const SUB_AGENTS = [
  { id: '69a1bec663cead3f400eb1f3', name: 'Messaging Agent', desc: 'Send & manage messages' },
  { id: '69a1bec7ddd8356cffb794ee', name: 'Channel Management', desc: 'Create & manage channels' },
  { id: '69a1bec7943cd9a49e640927', name: 'User & Team Agent', desc: 'Manage users & teams' },
  { id: '69a1bec894f34c9b935dc51c', name: 'Meeting & Chat Agent', desc: 'Schedule meetings & chats' },
]

// ==================== TYPES ====================
type ViewType = 'dashboard' | 'messages' | 'channels' | 'users' | 'meetings'

interface ChatMessage {
  id: string
  role: 'user' | 'assistant'
  content: string
  timestamp: string
  action?: string
  status?: string
  data?: any
}

// ==================== SAMPLE DATA ====================
const SAMPLE_MESSAGES: ChatMessage[] = [
  {
    id: 's1',
    role: 'user',
    content: 'List all my teams',
    timestamp: '10:30 AM',
  },
  {
    id: 's2',
    role: 'assistant',
    content: 'Successfully listed all 5 teams you have access to.',
    timestamp: '10:31 AM',
    action: 'routed_to_user_team_agent',
    status: 'success',
    data: {
      teams: [
        { name: 'Engineering', id: 'eng001', visibility: 'private' },
        { name: 'Marketing', id: 'mkt002', visibility: 'public' },
        { name: 'Product Design', id: 'prd003', visibility: 'private' },
        { name: 'Sales Operations', id: 'sal004', visibility: 'public' },
        { name: 'Company Wide', id: 'cmp005', visibility: 'public' },
      ],
    },
  },
  {
    id: 's3',
    role: 'user',
    content: 'Send a message to #general in Engineering: "Sprint planning moved to 3 PM"',
    timestamp: '10:33 AM',
  },
  {
    id: 's4',
    role: 'assistant',
    content: 'Message sent successfully to #general channel in Engineering team.',
    timestamp: '10:34 AM',
    action: 'sent_channel_message',
    status: 'success',
    data: { message_id: 'msg123', channel: 'general', team: 'Engineering' },
  },
  {
    id: 's5',
    role: 'user',
    content: 'Create a meeting called "Design Review" for tomorrow at 2 PM with alice@company.com',
    timestamp: '10:36 AM',
  },
  {
    id: 's6',
    role: 'assistant',
    content: 'Meeting "Design Review" created for February 28, 2026 at 2:00 PM with 1 attendee.',
    timestamp: '10:37 AM',
    action: 'created_meeting',
    status: 'success',
    data: { meeting_id: 'meet789', subject: 'Design Review', join_url: 'https://teams.microsoft.com/l/meet789' },
  },
]

const SAMPLE_STATS = {
  totalTeams: 5,
  totalChannels: 18,
  totalMembers: 47,
  activeMeetings: 2,
}

const SAMPLE_ACTIVITY = [
  { id: 'a1', text: 'Message sent to #general in Engineering', time: '2 min ago', type: 'message' },
  { id: 'a2', text: 'New channel #design-feedback created', time: '15 min ago', type: 'channel' },
  { id: 'a3', text: 'Meeting "Sprint Planning" scheduled', time: '1 hr ago', type: 'meeting' },
  { id: 'a4', text: 'User bob@company.com added to Sales', time: '2 hrs ago', type: 'user' },
]

// ==================== ERROR BOUNDARY ====================
class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; error: string }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props)
    this.state = { hasError: false, error: '' }
  }
  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error: error.message }
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-background text-foreground">
          <div className="text-center p-8 max-w-md">
            <h2 className="text-xl font-semibold mb-2">Something went wrong</h2>
            <p className="text-muted-foreground mb-4 text-sm">{this.state.error}</p>
            <button
              onClick={() => this.setState({ hasError: false, error: '' })}
              className="px-4 py-2 bg-primary text-primary-foreground rounded-md text-sm"
            >
              Try again
            </button>
          </div>
        </div>
      )
    }
    return this.props.children
  }
}

// ==================== HELPERS ====================
function generateId(): string {
  return Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15)
}

function formatInline(text: string) {
  const parts = text.split(/\*\*(.*?)\*\*/g)
  if (parts.length === 1) return text
  return parts.map((part, i) =>
    i % 2 === 1 ? (
      <strong key={i} className="font-semibold">
        {part}
      </strong>
    ) : (
      part
    )
  )
}

function renderMarkdown(text: string) {
  if (!text) return null
  return (
    <div className="space-y-1.5">
      {text.split('\n').map((line, i) => {
        if (line.startsWith('### '))
          return (
            <h4 key={i} className="font-semibold text-sm mt-3 mb-1">
              {line.slice(4)}
            </h4>
          )
        if (line.startsWith('## '))
          return (
            <h3 key={i} className="font-semibold text-base mt-3 mb-1">
              {line.slice(3)}
            </h3>
          )
        if (line.startsWith('# '))
          return (
            <h2 key={i} className="font-bold text-lg mt-4 mb-2">
              {line.slice(2)}
            </h2>
          )
        if (line.startsWith('- ') || line.startsWith('* '))
          return (
            <li key={i} className="ml-4 list-disc text-sm">
              {formatInline(line.slice(2))}
            </li>
          )
        if (/^\d+\.\s/.test(line))
          return (
            <li key={i} className="ml-4 list-decimal text-sm">
              {formatInline(line.replace(/^\d+\.\s/, ''))}
            </li>
          )
        if (!line.trim()) return <div key={i} className="h-1" />
        return (
          <p key={i} className="text-sm">
            {formatInline(line)}
          </p>
        )
      })}
    </div>
  )
}

function getTimeString(): string {
  const now = new Date()
  return now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
}

// Deep parse: recursively parse any stringified JSON within an object
function deepParseJSON(value: any, depth = 0): any {
  if (depth > 5) return value
  if (typeof value === 'string') {
    const trimmed = value.trim()
    if ((trimmed.startsWith('{') && trimmed.endsWith('}')) || (trimmed.startsWith('[') && trimmed.endsWith(']'))) {
      try {
        const parsed = JSON.parse(trimmed)
        return deepParseJSON(parsed, depth + 1)
      } catch {
        return value
      }
    }
    return value
  }
  if (Array.isArray(value)) {
    return value.map((item) => deepParseJSON(item, depth + 1))
  }
  if (value && typeof value === 'object') {
    const result: Record<string, any> = {}
    for (const [k, v] of Object.entries(value)) {
      result[k] = deepParseJSON(v, depth + 1)
    }
    return result
  }
  return value
}

// Extract arrays from deeply nested data objects
function findArraysInData(data: any): { users: any[]; members: any[]; teams: any[]; channels: any[]; meetings: any[]; generic: any[] } {
  const result = { users: [] as any[], members: [] as any[], teams: [] as any[], channels: [] as any[], meetings: [] as any[], generic: [] as any[] }
  if (!data || typeof data !== 'object') return result

  // If data itself is an array, try to categorize items
  if (Array.isArray(data)) {
    const firstItem = data[0]
    if (firstItem) {
      if (firstItem.displayName || firstItem.email || firstItem.userPrincipalName || firstItem.mail) {
        result.users = data
      } else if (firstItem.name && (firstItem.visibility || firstItem.isArchived !== undefined)) {
        result.teams = data
      } else if (firstItem.displayName && firstItem.membershipType) {
        result.channels = data
      } else if (firstItem.subject || firstItem.meetingId || firstItem.joinUrl) {
        result.meetings = data
      } else {
        result.generic = data
      }
    }
    return result
  }

  // Check all common key patterns
  const userKeys = ['users', 'value', 'members', 'people', 'results', 'data']
  const teamKeys = ['teams', 'value', 'results', 'data']
  const channelKeys = ['channels', 'value', 'results', 'data']
  const meetingKeys = ['meetings', 'value', 'results', 'data']

  for (const [key, val] of Object.entries(data)) {
    if (!Array.isArray(val) || val.length === 0) continue
    const first = val[0]
    if (!first || typeof first !== 'object') continue

    // Categorize based on item shape
    if (first.displayName || first.email || first.userPrincipalName || first.mail || first.givenName) {
      result.users = [...result.users, ...val]
    } else if (first.name && (first.visibility || first.isArchived !== undefined || first.webUrl)) {
      result.teams = [...result.teams, ...val]
    } else if ((first.displayName || first.name) && (first.membershipType || first.channelType)) {
      result.channels = [...result.channels, ...val]
    } else if (first.subject || first.meetingId || first.joinUrl || first.join_url) {
      result.meetings = [...result.meetings, ...val]
    } else if (key === 'users' || key === 'members' || key === 'people') {
      result.users = [...result.users, ...val]
    } else if (key === 'teams') {
      result.teams = [...result.teams, ...val]
    } else if (key === 'channels') {
      result.channels = [...result.channels, ...val]
    } else if (key === 'meetings') {
      result.meetings = [...result.meetings, ...val]
    } else {
      result.generic = [...result.generic, ...val]
    }
  }

  return result
}

// Normalize a user object from various API shapes
function normalizeUser(u: any): { displayName: string; email: string; role: string; department: string; id: string } {
  return {
    displayName: u?.displayName ?? u?.display_name ?? u?.name ?? u?.givenName ?? 'Unknown',
    email: u?.email ?? u?.mail ?? u?.userPrincipalName ?? u?.emailAddress ?? '',
    role: u?.role ?? (Array.isArray(u?.roles) && u.roles.length > 0 ? u.roles[0] : u?.jobTitle ?? 'Member'),
    department: u?.department ?? u?.officeLocation ?? '',
    id: u?.id ?? u?.userId ?? '',
  }
}

// Normalize a team object
function normalizeTeam(t: any): { name: string; id: string; visibility: string; description: string } {
  return {
    name: t?.displayName ?? t?.name ?? 'Unknown',
    id: t?.id ?? t?.teamId ?? '',
    visibility: t?.visibility ?? (t?.isArchived ? 'archived' : 'active'),
    description: t?.description ?? '',
  }
}

// Normalize a channel object
function normalizeChannel(c: any): { name: string; id: string; type: string; description: string; team: string } {
  return {
    name: c?.displayName ?? c?.name ?? 'Unknown',
    id: c?.id ?? c?.channelId ?? '',
    type: c?.membershipType ?? c?.channelType ?? c?.type ?? 'standard',
    description: c?.description ?? '',
    team: c?.team ?? c?.teamName ?? '',
  }
}

// ==================== SIDEBAR COMPONENT ====================
function Sidebar({
  currentView,
  setCurrentView,
  collapsed,
  setCollapsed,
}: {
  currentView: ViewType
  setCurrentView: (v: ViewType) => void
  collapsed: boolean
  setCollapsed: (v: boolean) => void
}) {
  const navItems: { id: ViewType; label: string; icon: React.ReactNode }[] = [
    { id: 'dashboard', label: 'Dashboard', icon: <HiOutlineSquares2X2 className="w-5 h-5" /> },
    { id: 'messages', label: 'Messages', icon: <HiOutlineChatBubbleLeftRight className="w-5 h-5" /> },
    { id: 'channels', label: 'Channels & Teams', icon: <HiOutlineHashtag className="w-5 h-5" /> },
    { id: 'users', label: 'Users & Members', icon: <HiOutlineUsers className="w-5 h-5" /> },
    { id: 'meetings', label: 'Meetings', icon: <HiOutlineVideoCamera className="w-5 h-5" /> },
  ]

  return (
    <div
      className={`h-full flex flex-col transition-all duration-300 ${collapsed ? 'w-16' : 'w-60'}`}
      style={{ background: 'hsl(225 50% 8%)' }}
    >
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-border/40">
        {!collapsed && (
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-primary/20 flex items-center justify-center">
              <HiOutlineCommandLine className="w-5 h-5 text-primary" />
            </div>
            <div>
              <h1 className="text-sm font-bold text-foreground leading-tight">Teams</h1>
              <p className="text-[10px] text-muted-foreground leading-tight">Command Center</p>
            </div>
          </div>
        )}
        <button
          onClick={() => setCollapsed(!collapsed)}
          className="p-1.5 rounded-md hover:bg-secondary/50 text-muted-foreground hover:text-foreground transition-colors"
        >
          {collapsed ? <FiMenu className="w-4 h-4" /> : <FiChevronLeft className="w-4 h-4" />}
        </button>
      </div>

      {/* Nav */}
      <nav className="flex-1 p-2 space-y-1">
        {navItems.map((item) => (
          <button
            key={item.id}
            onClick={() => setCurrentView(item.id)}
            className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-200 ${currentView === item.id ? 'bg-primary/15 text-primary shadow-sm shadow-primary/10' : 'text-muted-foreground hover:text-foreground hover:bg-secondary/50'}`}
          >
            {item.icon}
            {!collapsed && <span>{item.label}</span>}
          </button>
        ))}
      </nav>

      {/* Agent Status */}
      {!collapsed && (
        <div className="p-3 border-t border-border/40">
          <div className="glass-card rounded-lg p-3">
            <div className="flex items-center gap-2 mb-2">
              <BiBot className="w-4 h-4 text-primary" />
              <span className="text-xs font-semibold text-foreground">Agent Status</span>
            </div>
            <div className="space-y-1.5">
              {SUB_AGENTS.map((agent) => (
                <div key={agent.id} className="flex items-center gap-2">
                  <div className="w-1.5 h-1.5 rounded-full bg-accent" />
                  <span className="text-[10px] text-muted-foreground truncate">{agent.name}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

// ==================== CHAT INTERFACE ====================
function ChatInterface({
  messages,
  onSendMessage,
  loading,
  activeAgentId,
}: {
  messages: ChatMessage[]
  onSendMessage: (msg: string) => void
  loading: boolean
  activeAgentId: string | null
}) {
  const [inputValue, setInputValue] = useState('')
  const scrollRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight
    }
  }, [messages])

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!inputValue.trim() || loading) return
    onSendMessage(inputValue.trim())
    setInputValue('')
  }

  return (
    <div className="flex flex-col h-full">
      {/* Chat Header */}
      <div className="flex items-center justify-between px-5 py-3 border-b border-border/40">
        <div className="flex items-center gap-2">
          <HiOutlineCommandLine className="w-5 h-5 text-primary" />
          <h2 className="text-sm font-semibold text-foreground">Command Chat</h2>
        </div>
        {activeAgentId && (
          <Badge variant="outline" className="text-[10px] border-primary/30 text-primary">
            <HiOutlineArrowPath className="w-3 h-3 mr-1 animate-spin" />
            Processing
          </Badge>
        )}
      </div>

      {/* Messages */}
      <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.length === 0 && (
          <div className="flex flex-col items-center justify-center h-full text-center">
            <div className="w-16 h-16 rounded-2xl bg-primary/10 flex items-center justify-center mb-4">
              <BiBot className="w-8 h-8 text-primary" />
            </div>
            <h3 className="text-base font-semibold text-foreground mb-1">Teams Command Center</h3>
            <p className="text-sm text-muted-foreground max-w-sm">
              Send commands to manage your Microsoft Teams. Try &quot;List all my teams&quot; or &quot;Create a channel&quot;.
            </p>
          </div>
        )}
        {messages.map((msg) => (
          <div key={msg.id} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
            <div
              className={`max-w-[85%] rounded-2xl px-4 py-3 ${msg.role === 'user' ? 'bg-primary text-primary-foreground rounded-br-md' : 'glass-card rounded-bl-md'}`}
            >
              {msg.role === 'assistant' && msg.status && (
                <div className="flex items-center gap-1.5 mb-2">
                  {msg.status === 'success' ? (
                    <HiOutlineCheckCircle className="w-3.5 h-3.5 text-accent" />
                  ) : (
                    <HiOutlineExclamationCircle className="w-3.5 h-3.5 text-destructive" />
                  )}
                  <Badge
                    variant={msg.status === 'success' ? 'secondary' : 'destructive'}
                    className="text-[10px] px-1.5 py-0"
                  >
                    {msg.status}
                  </Badge>
                  {msg.action && (
                    <span className="text-[10px] text-muted-foreground">{msg.action}</span>
                  )}
                </div>
              )}
              <div className="text-sm">{renderMarkdown(msg.content)}</div>
              {msg.role === 'assistant' && msg.data && (
                <AgentDataDisplay data={msg.data} />
              )}
              <span className={`text-[10px] mt-1.5 block ${msg.role === 'user' ? 'text-primary-foreground/60' : 'text-muted-foreground'}`}>
                {msg.timestamp}
              </span>
            </div>
          </div>
        ))}
        {loading && (
          <div className="flex justify-start">
            <div className="glass-card rounded-2xl rounded-bl-md px-4 py-3">
              <div className="flex items-center gap-2">
                <HiOutlineArrowPath className="w-4 h-4 text-primary animate-spin" />
                <span className="text-sm text-muted-foreground">Processing command...</span>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Input */}
      <div className="p-4 border-t border-border/40">
        <form onSubmit={handleSubmit} className="flex gap-2">
          <Input
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            placeholder="Type a command... e.g. 'List all teams'"
            className="flex-1 bg-secondary/50 border-border/40 text-foreground placeholder:text-muted-foreground"
            disabled={loading}
          />
          <Button type="submit" disabled={loading || !inputValue.trim()} size="default">
            <FiSend className="w-4 h-4" />
          </Button>
        </form>
      </div>
    </div>
  )
}

// ==================== AGENT DATA DISPLAY ====================
function AgentDataDisplay({ data }: { data: any }) {
  if (!data || typeof data !== 'object') return null

  const extracted = findArraysInData(data)
  const sections: React.ReactNode[] = []

  // Users / Members
  if (extracted.users.length > 0) {
    const normalized = extracted.users.map(normalizeUser)
    sections.push(
      <div key="users" className="mt-3 space-y-1.5">
        <div className="text-[10px] text-muted-foreground uppercase mb-1 font-semibold">Users ({normalized.length})</div>
        {normalized.slice(0, 10).map((u, i) => (
          <div key={u.id || u.email || i} className="flex items-center justify-between bg-secondary/30 rounded-lg px-3 py-2">
            <div className="flex items-center gap-2">
              <div className="w-6 h-6 rounded-full bg-primary/15 flex items-center justify-center text-primary text-[10px] font-bold">
                {u.displayName.charAt(0)}
              </div>
              <div>
                <span className="text-sm font-medium">{u.displayName}</span>
                {u.email && <span className="text-[10px] text-muted-foreground ml-2">{u.email}</span>}
              </div>
            </div>
            {u.role && <Badge variant="outline" className="text-[10px]">{u.role}</Badge>}
          </div>
        ))}
        {normalized.length > 10 && <p className="text-[10px] text-muted-foreground text-center">...and {normalized.length - 10} more</p>}
      </div>
    )
  }

  // Members (if separate from users)
  if (extracted.members.length > 0) {
    sections.push(
      <div key="members" className="mt-3 space-y-1.5">
        <div className="text-[10px] text-muted-foreground uppercase mb-1 font-semibold">Members ({extracted.members.length})</div>
        {extracted.members.slice(0, 10).map((m: any, i: number) => (
          <div key={m?.id ?? i} className="flex items-center gap-2 bg-secondary/30 rounded-lg px-3 py-2">
            <HiOutlineUserGroup className="w-4 h-4 text-primary" />
            <span className="text-sm">{m?.displayName ?? m?.email ?? m?.name ?? 'Unknown'}</span>
            {m?.roles && Array.isArray(m.roles) && m.roles.map((r: string, j: number) => (
              <Badge key={j} variant="outline" className="text-[10px]">{r}</Badge>
            ))}
          </div>
        ))}
      </div>
    )
  }

  // Teams
  if (extracted.teams.length > 0) {
    const normalized = extracted.teams.map(normalizeTeam)
    sections.push(
      <div key="teams" className="mt-3 space-y-1.5">
        <div className="text-[10px] text-muted-foreground uppercase mb-1 font-semibold">Teams ({normalized.length})</div>
        {normalized.map((team, i) => (
          <div key={team.id || i} className="flex items-center justify-between bg-secondary/30 rounded-lg px-3 py-2">
            <div className="flex items-center gap-2">
              <HiOutlineBuildingOffice className="w-4 h-4 text-primary" />
              <span className="text-sm font-medium">{team.name}</span>
            </div>
            <Badge variant="outline" className="text-[10px]">
              {team.visibility === 'private' ? <HiOutlineLockClosed className="w-3 h-3 mr-1" /> : <HiOutlineGlobeAlt className="w-3 h-3 mr-1" />}
              {team.visibility}
            </Badge>
          </div>
        ))}
      </div>
    )
  }

  // Channels
  if (extracted.channels.length > 0) {
    const normalized = extracted.channels.map(normalizeChannel)
    sections.push(
      <div key="channels" className="mt-3 space-y-1.5">
        <div className="text-[10px] text-muted-foreground uppercase mb-1 font-semibold">Channels ({normalized.length})</div>
        {normalized.map((ch, i) => (
          <div key={ch.id || i} className="flex items-center gap-2 bg-secondary/30 rounded-lg px-3 py-2">
            <HiOutlineHashtag className="w-4 h-4 text-primary" />
            <span className="text-sm">{ch.name}</span>
            {ch.type && <Badge variant="outline" className="text-[10px]">{ch.type}</Badge>}
          </div>
        ))}
      </div>
    )
  }

  // Meetings
  if (extracted.meetings.length > 0) {
    sections.push(
      <div key="meetings" className="mt-3 space-y-1.5">
        {extracted.meetings.map((meeting: any, i: number) => (
          <div key={meeting?.meeting_id ?? meeting?.meetingId ?? i} className="bg-secondary/30 rounded-lg px-3 py-2 space-y-1">
            {(meeting?.subject ?? meeting?.topic) && (
              <div className="flex items-center gap-2">
                <HiOutlineVideoCamera className="w-4 h-4 text-primary" />
                <span className="text-sm font-medium">{meeting.subject ?? meeting.topic}</span>
              </div>
            )}
            {(meeting?.join_url ?? meeting?.joinUrl ?? meeting?.joinWebUrl) && (
              <a href={meeting.join_url ?? meeting.joinUrl ?? meeting.joinWebUrl} target="_blank" rel="noopener noreferrer" className="text-xs text-primary hover:underline block truncate">
                Join Meeting Link
              </a>
            )}
          </div>
        ))}
      </div>
    )
  }

  // If we found categorized data, render it
  if (sections.length > 0) return <>{sections}</>

  // Message-specific data
  if (data?.message_id || data?.channel) {
    return (
      <div className="mt-3 bg-secondary/30 rounded-lg px-3 py-2">
        <div className="flex items-center gap-2">
          <HiOutlineEnvelope className="w-4 h-4 text-accent" />
          <span className="text-xs text-muted-foreground">
            {data?.channel ? `Channel: #${data.channel}` : ''} {data?.team ? `in ${data.team}` : ''}
          </span>
        </div>
      </div>
    )
  }

  // Generic key-value display for any remaining data
  if (extracted.generic.length > 0) {
    return (
      <div className="mt-3 space-y-1.5">
        {extracted.generic.slice(0, 10).map((item: any, i: number) => (
          <div key={i} className="bg-secondary/30 rounded-lg px-3 py-2">
            <span className="text-xs text-foreground">{typeof item === 'string' ? item : JSON.stringify(item, null, 1)}</span>
          </div>
        ))}
      </div>
    )
  }

  // Fallback: flat key-value display
  const entries = Object.entries(data).filter(([, v]) => v !== null && v !== undefined)
  if (entries.length === 0) return null
  return (
    <div className="mt-3 bg-secondary/30 rounded-lg px-3 py-2 space-y-1">
      {entries.map(([key, value]) => (
        <div key={key} className="flex items-start gap-2">
          <span className="text-[10px] text-muted-foreground uppercase shrink-0">{key.replace(/_/g, ' ')}:</span>
          <span className="text-xs text-foreground break-all">{typeof value === 'string' ? value : JSON.stringify(value)}</span>
        </div>
      ))}
    </div>
  )
}

// ==================== QUICK ACTION MODAL ====================
function QuickActionModal({
  type,
  open,
  onOpenChange,
  onSubmit,
  loading,
}: {
  type: 'message' | 'channel' | 'meeting' | 'team' | 'member' | 'users' | null
  open: boolean
  onOpenChange: (v: boolean) => void
  onSubmit: (msg: string) => void
  loading: boolean
}) {
  const [formData, setFormData] = useState<Record<string, string>>({})

  useEffect(() => {
    if (open) setFormData({})
  }, [open])

  const update = (key: string, val: string) => {
    setFormData((prev) => ({ ...prev, [key]: val }))
  }

  const handleSubmit = () => {
    let message = ''
    switch (type) {
      case 'message':
        message = `Send a message to the channel "${formData.channel || 'General'}" in team "${formData.team || ''}" with content: ${formData.content || ''}`
        break
      case 'channel':
        message = `Create a new channel called "${formData.channelName || ''}" in team "${formData.team || ''}" with description: ${formData.description || 'No description'}`
        break
      case 'meeting':
        message = `Create a meeting called "${formData.subject || ''}" on ${formData.date || 'today'} at ${formData.time || '10:00 AM'} with attendees: ${formData.attendees || ''}`
        break
      case 'team':
        message = `Create a new team called "${formData.teamName || ''}" with description "${formData.description || ''}" and visibility ${formData.visibility || 'private'}`
        break
      case 'member':
        message = `Add user ${formData.email || ''} to team "${formData.team || ''}"`
        break
      case 'users':
        message = 'List all users in my organization'
        break
      default:
        return
    }
    onSubmit(message)
  }

  const modalConfig: Record<string, { title: string; desc: string }> = {
    message: { title: 'Send Message', desc: 'Send a message to a Teams channel' },
    channel: { title: 'Create Channel', desc: 'Create a new channel in a team' },
    meeting: { title: 'Schedule Meeting', desc: 'Schedule a new Teams meeting' },
    team: { title: 'Create Team', desc: 'Create a new Microsoft Team' },
    member: { title: 'Add Member', desc: 'Add a member to a team' },
    users: { title: 'List Users', desc: 'Retrieve all users in your organization' },
  }

  const config = type ? modalConfig[type] : null

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="glass-card border-border/40 max-w-md">
        <DialogHeader>
          <DialogTitle>{config?.title ?? 'Action'}</DialogTitle>
          <DialogDescription>{config?.desc ?? ''}</DialogDescription>
        </DialogHeader>
        <div className="space-y-4 py-2">
          {type === 'message' && (
            <>
              <div>
                <Label htmlFor="qa-team">Team Name</Label>
                <Input id="qa-team" placeholder="Engineering" value={formData.team ?? ''} onChange={(e) => update('team', e.target.value)} className="mt-1 bg-secondary/50 border-border/40" />
              </div>
              <div>
                <Label htmlFor="qa-channel">Channel Name</Label>
                <Input id="qa-channel" placeholder="General" value={formData.channel ?? ''} onChange={(e) => update('channel', e.target.value)} className="mt-1 bg-secondary/50 border-border/40" />
              </div>
              <div>
                <Label htmlFor="qa-content">Message</Label>
                <Textarea id="qa-content" placeholder="Type your message..." value={formData.content ?? ''} onChange={(e) => update('content', e.target.value)} rows={3} className="mt-1 bg-secondary/50 border-border/40" />
              </div>
            </>
          )}
          {type === 'channel' && (
            <>
              <div>
                <Label htmlFor="qa-team2">Team Name</Label>
                <Input id="qa-team2" placeholder="Engineering" value={formData.team ?? ''} onChange={(e) => update('team', e.target.value)} className="mt-1 bg-secondary/50 border-border/40" />
              </div>
              <div>
                <Label htmlFor="qa-chname">Channel Name</Label>
                <Input id="qa-chname" placeholder="design-review" value={formData.channelName ?? ''} onChange={(e) => update('channelName', e.target.value)} className="mt-1 bg-secondary/50 border-border/40" />
              </div>
              <div>
                <Label htmlFor="qa-chdesc">Description</Label>
                <Textarea id="qa-chdesc" placeholder="Channel for design reviews" value={formData.description ?? ''} onChange={(e) => update('description', e.target.value)} rows={2} className="mt-1 bg-secondary/50 border-border/40" />
              </div>
            </>
          )}
          {type === 'meeting' && (
            <>
              <div>
                <Label htmlFor="qa-subject">Subject</Label>
                <Input id="qa-subject" placeholder="Sprint Planning" value={formData.subject ?? ''} onChange={(e) => update('subject', e.target.value)} className="mt-1 bg-secondary/50 border-border/40" />
              </div>
              <div>
                <Label htmlFor="qa-attendees">Attendees (comma-separated emails)</Label>
                <Input id="qa-attendees" placeholder="alice@co.com, bob@co.com" value={formData.attendees ?? ''} onChange={(e) => update('attendees', e.target.value)} className="mt-1 bg-secondary/50 border-border/40" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label htmlFor="qa-date">Date</Label>
                  <Input id="qa-date" type="date" value={formData.date ?? ''} onChange={(e) => update('date', e.target.value)} className="mt-1 bg-secondary/50 border-border/40" />
                </div>
                <div>
                  <Label htmlFor="qa-time">Time</Label>
                  <Input id="qa-time" type="time" value={formData.time ?? ''} onChange={(e) => update('time', e.target.value)} className="mt-1 bg-secondary/50 border-border/40" />
                </div>
              </div>
            </>
          )}
          {type === 'team' && (
            <>
              <div>
                <Label htmlFor="qa-tname">Team Name</Label>
                <Input id="qa-tname" placeholder="Project Alpha" value={formData.teamName ?? ''} onChange={(e) => update('teamName', e.target.value)} className="mt-1 bg-secondary/50 border-border/40" />
              </div>
              <div>
                <Label htmlFor="qa-tdesc">Description</Label>
                <Textarea id="qa-tdesc" placeholder="Team for Project Alpha" value={formData.description ?? ''} onChange={(e) => update('description', e.target.value)} rows={2} className="mt-1 bg-secondary/50 border-border/40" />
              </div>
              <div>
                <Label htmlFor="qa-vis">Visibility</Label>
                <Select value={formData.visibility ?? 'private'} onValueChange={(v) => update('visibility', v)}>
                  <SelectTrigger className="mt-1 bg-secondary/50 border-border/40">
                    <SelectValue placeholder="Select visibility" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="private">Private</SelectItem>
                    <SelectItem value="public">Public</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </>
          )}
          {type === 'member' && (
            <>
              <div>
                <Label htmlFor="qa-mteam">Team Name</Label>
                <Input id="qa-mteam" placeholder="Engineering" value={formData.team ?? ''} onChange={(e) => update('team', e.target.value)} className="mt-1 bg-secondary/50 border-border/40" />
              </div>
              <div>
                <Label htmlFor="qa-email">Member Email</Label>
                <Input id="qa-email" type="email" placeholder="user@company.com" value={formData.email ?? ''} onChange={(e) => update('email', e.target.value)} className="mt-1 bg-secondary/50 border-border/40" />
              </div>
            </>
          )}
          {type === 'users' && (
            <div className="flex items-center gap-2 p-3 bg-secondary/30 rounded-lg">
              <HiOutlineInformationCircle className="w-5 h-5 text-primary" />
              <p className="text-sm text-muted-foreground">
                This will retrieve all users in your Microsoft Teams organization.
              </p>
            </div>
          )}
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} className="border-border/40">
            Cancel
          </Button>
          <Button onClick={handleSubmit} disabled={loading}>
            {loading ? (
              <HiOutlineArrowPath className="w-4 h-4 animate-spin mr-1" />
            ) : (
              <HiOutlineBolt className="w-4 h-4 mr-1" />
            )}
            Execute
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

// ==================== DASHBOARD PANEL ====================
function DashboardPanel({
  sampleMode,
  stats,
  activity,
  onQuickAction,
  loading,
}: {
  sampleMode: boolean
  stats: typeof SAMPLE_STATS | null
  activity: typeof SAMPLE_ACTIVITY
  onQuickAction: (type: 'message' | 'channel' | 'meeting' | 'team' | 'member' | 'users') => void
  loading: boolean
}) {
  const displayStats = sampleMode ? SAMPLE_STATS : stats
  const displayActivity = sampleMode ? SAMPLE_ACTIVITY : activity

  const statCards = [
    { label: 'Teams', value: displayStats?.totalTeams ?? '--', icon: <HiOutlineBuildingOffice className="w-5 h-5" />, color: 'text-primary' },
    { label: 'Channels', value: displayStats?.totalChannels ?? '--', icon: <HiOutlineHashtag className="w-5 h-5" />, color: 'text-accent' },
    { label: 'Members', value: displayStats?.totalMembers ?? '--', icon: <HiOutlineUserGroup className="w-5 h-5" />, color: 'text-[hsl(280,60%,55%)]' },
    { label: 'Meetings', value: displayStats?.activeMeetings ?? '--', icon: <HiOutlineVideoCamera className="w-5 h-5" />, color: 'text-[hsl(45,90%,50%)]' },
  ]

  const quickActions = [
    { type: 'message' as const, label: 'Send Message', icon: <HiOutlinePaperAirplane className="w-5 h-5" />, desc: 'Message a channel' },
    { type: 'channel' as const, label: 'Create Channel', icon: <HiOutlinePlusCircle className="w-5 h-5" />, desc: 'New channel' },
    { type: 'users' as const, label: 'List Users', icon: <HiOutlineUsers className="w-5 h-5" />, desc: 'View all users' },
    { type: 'meeting' as const, label: 'Schedule Meeting', icon: <HiOutlineCalendarDays className="w-5 h-5" />, desc: 'Create meeting' },
    { type: 'team' as const, label: 'Create Team', icon: <HiOutlineBuildingOffice className="w-5 h-5" />, desc: 'New team' },
    { type: 'member' as const, label: 'Add Member', icon: <HiOutlineUserGroup className="w-5 h-5" />, desc: 'Add to team' },
  ]

  return (
    <ScrollArea className="h-full">
      <div className="p-4 space-y-4">
        {/* Stats */}
        <div>
          <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-3">Overview</h3>
          <div className="grid grid-cols-2 gap-2">
            {statCards.map((s) => (
              <div key={s.label} className="glass-card glass-card-hover rounded-xl p-3 transition-all duration-200 cursor-default">
                <div className={`${s.color} mb-1`}>{s.icon}</div>
                <p className="text-xl font-bold text-foreground">{s.value}</p>
                <p className="text-[10px] text-muted-foreground">{s.label}</p>
              </div>
            ))}
          </div>
        </div>

        <Separator className="bg-border/40" />

        {/* Quick Actions */}
        <div>
          <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-3">Quick Actions</h3>
          <div className="grid grid-cols-2 gap-2">
            {quickActions.map((action) => (
              <button
                key={action.type}
                onClick={() => onQuickAction(action.type)}
                disabled={loading}
                className="glass-card glass-card-hover rounded-xl p-3 text-left transition-all duration-200 hover:border-primary/30 group"
              >
                <div className="text-primary mb-1 group-hover:scale-110 transition-transform">{action.icon}</div>
                <p className="text-xs font-semibold text-foreground">{action.label}</p>
                <p className="text-[10px] text-muted-foreground">{action.desc}</p>
              </button>
            ))}
          </div>
        </div>

        <Separator className="bg-border/40" />

        {/* Activity Feed */}
        <div>
          <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-3">Recent Activity</h3>
          {Array.isArray(displayActivity) && displayActivity.length > 0 ? (
            <div className="space-y-2">
              {displayActivity.map((item) => (
                <div key={item.id} className="flex items-start gap-3 glass-card rounded-lg p-3 transition-all glass-card-hover">
                  <div className="mt-0.5">
                    {item.type === 'message' && <HiOutlineChatBubbleLeftRight className="w-4 h-4 text-primary" />}
                    {item.type === 'channel' && <HiOutlineHashtag className="w-4 h-4 text-accent" />}
                    {item.type === 'meeting' && <HiOutlineVideoCamera className="w-4 h-4 text-[hsl(45,90%,50%)]" />}
                    {item.type === 'user' && <HiOutlineUserGroup className="w-4 h-4 text-[hsl(280,60%,55%)]" />}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs text-foreground leading-snug">{item.text}</p>
                    <p className="text-[10px] text-muted-foreground mt-0.5">{item.time}</p>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-6">
              <p className="text-sm text-muted-foreground">No recent activity</p>
              <p className="text-xs text-muted-foreground mt-1">Actions will appear here</p>
            </div>
          )}
        </div>
      </div>
    </ScrollArea>
  )
}

// ==================== MESSAGES VIEW ====================
function MessagesView({
  onSendMessage,
  loading,
  sampleMode,
}: {
  onSendMessage: (msg: string) => void
  loading: boolean
  sampleMode: boolean
}) {
  const [msgForm, setMsgForm] = useState({ team: '', channel: '', content: '' })

  const sampleChannels = [
    { team: 'Engineering', channels: ['General', 'Code Reviews', 'Deployments'] },
    { team: 'Marketing', channels: ['General', 'Campaigns', 'Analytics'] },
    { team: 'Product Design', channels: ['General', 'UI-UX', 'Prototypes'] },
  ]

  const handleSend = () => {
    if (!msgForm.team || !msgForm.channel || !msgForm.content) return
    onSendMessage(
      `Send a message to the channel "${msgForm.channel}" in team "${msgForm.team}" with content: ${msgForm.content}`
    )
    setMsgForm((prev) => ({ ...prev, content: '' }))
  }

  return (
    <div className="h-full flex">
      {/* Channel Tree */}
      <div className="w-56 border-r border-border/40 flex flex-col" style={{ background: 'hsl(225 50% 8% / 0.5)' }}>
        <div className="p-3 border-b border-border/40">
          <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Channels</h3>
        </div>
        <ScrollArea className="flex-1">
          <div className="p-2 space-y-1">
            {sampleMode ? (
              sampleChannels.map((teamGroup) => (
                <div key={teamGroup.team} className="mb-3">
                  <div className="flex items-center gap-1.5 px-2 py-1">
                    <HiOutlineChevronDown className="w-3 h-3 text-muted-foreground" />
                    <span className="text-xs font-semibold text-foreground">{teamGroup.team}</span>
                  </div>
                  {teamGroup.channels.map((ch) => (
                    <button
                      key={ch}
                      onClick={() => setMsgForm((prev) => ({ ...prev, team: teamGroup.team, channel: ch }))}
                      className={`w-full flex items-center gap-2 px-4 py-1.5 text-xs rounded-md transition-colors ${msgForm.team === teamGroup.team && msgForm.channel === ch ? 'bg-primary/15 text-primary' : 'text-muted-foreground hover:text-foreground hover:bg-secondary/50'}`}
                    >
                      <HiOutlineHashtag className="w-3.5 h-3.5" />
                      {ch}
                    </button>
                  ))}
                </div>
              ))
            ) : (
              <div className="text-center py-8">
                <HiOutlineHashtag className="w-8 h-8 text-muted-foreground/30 mx-auto mb-2" />
                <p className="text-xs text-muted-foreground">No channels loaded</p>
                <p className="text-[10px] text-muted-foreground mt-1">Enable Sample Data or run &quot;List channels&quot;</p>
              </div>
            )}
          </div>
        </ScrollArea>
      </div>

      {/* Compose Panel */}
      <div className="flex-1 flex flex-col">
        <div className="p-4 border-b border-border/40">
          <h3 className="text-sm font-semibold text-foreground flex items-center gap-2">
            <HiOutlinePaperAirplane className="w-4 h-4 text-primary" />
            Compose Message
          </h3>
          {msgForm.team && msgForm.channel && (
            <p className="text-xs text-muted-foreground mt-1">
              Sending to #{msgForm.channel} in {msgForm.team}
            </p>
          )}
        </div>
        <div className="flex-1 p-4 space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label className="text-xs">Team Name</Label>
              <Input
                placeholder="Engineering"
                value={msgForm.team}
                onChange={(e) => setMsgForm((prev) => ({ ...prev, team: e.target.value }))}
                className="mt-1 bg-secondary/50 border-border/40 text-sm"
              />
            </div>
            <div>
              <Label className="text-xs">Channel Name</Label>
              <Input
                placeholder="General"
                value={msgForm.channel}
                onChange={(e) => setMsgForm((prev) => ({ ...prev, channel: e.target.value }))}
                className="mt-1 bg-secondary/50 border-border/40 text-sm"
              />
            </div>
          </div>
          <div>
            <Label className="text-xs">Message Content</Label>
            <Textarea
              placeholder="Type your message here..."
              value={msgForm.content}
              onChange={(e) => setMsgForm((prev) => ({ ...prev, content: e.target.value }))}
              rows={6}
              className="mt-1 bg-secondary/50 border-border/40 text-sm"
            />
          </div>
          <Button
            onClick={handleSend}
            disabled={loading || !msgForm.team || !msgForm.channel || !msgForm.content}
            className="w-full"
          >
            {loading ? (
              <HiOutlineArrowPath className="w-4 h-4 animate-spin mr-2" />
            ) : (
              <FiSend className="w-4 h-4 mr-2" />
            )}
            Send Message
          </Button>
        </div>
      </div>
    </div>
  )
}

// ==================== CHANNELS & TEAMS VIEW ====================
function ChannelsTeamsView({
  onSendMessage,
  loading,
  sampleMode,
  chatMessages,
}: {
  onSendMessage: (msg: string) => void
  loading: boolean
  sampleMode: boolean
  chatMessages: ChatMessage[]
}) {
  const [createTeamForm, setCreateTeamForm] = useState({ name: '', description: '', visibility: 'private' })
  const [createChannelForm, setCreateChannelForm] = useState({ team: '', name: '', description: '' })
  const [teamDialogOpen, setTeamDialogOpen] = useState(false)
  const [channelDialogOpen, setChannelDialogOpen] = useState(false)

  const sampleTeams = [
    { name: 'Engineering', id: 'eng001', visibility: 'private', channels: 6, members: 15 },
    { name: 'Marketing', id: 'mkt002', visibility: 'public', channels: 4, members: 8 },
    { name: 'Product Design', id: 'prd003', visibility: 'private', channels: 5, members: 12 },
    { name: 'Sales Operations', id: 'sal004', visibility: 'public', channels: 3, members: 10 },
  ]

  const sampleChannels = [
    { name: 'General', team: 'Engineering', type: 'standard', description: 'General discussions' },
    { name: 'Code Reviews', team: 'Engineering', type: 'standard', description: 'Code review threads' },
    { name: 'Deployments', team: 'Engineering', type: 'standard', description: 'Deployment notifications' },
    { name: 'General', team: 'Marketing', type: 'standard', description: 'Marketing general' },
    { name: 'Campaigns', team: 'Marketing', type: 'private', description: 'Campaign planning' },
  ]

  // Extract dynamic data from chat messages using flexible extraction
  const dynamicTeams: ReturnType<typeof normalizeTeam>[] = []
  const dynamicChannels: ReturnType<typeof normalizeChannel>[] = []
  chatMessages.forEach((msg) => {
    if (msg.role === 'assistant' && msg.data) {
      const extracted = findArraysInData(msg.data)
      extracted.teams.forEach((t: any) => {
        const norm = normalizeTeam(t)
        if (!dynamicTeams.find((dt) => dt.name === norm.name)) dynamicTeams.push(norm)
      })
      extracted.channels.forEach((c: any) => {
        const norm = normalizeChannel(c)
        if (!dynamicChannels.find((dc) => dc.name === norm.name)) dynamicChannels.push(norm)
      })
      // Check generic items for teams/channels shapes
      extracted.generic.forEach((item: any) => {
        if (item && typeof item === 'object') {
          if (item.displayName && (item.visibility || item.isArchived !== undefined)) {
            const norm = normalizeTeam(item)
            if (!dynamicTeams.find((dt) => dt.name === norm.name)) dynamicTeams.push(norm)
          } else if (item.displayName && (item.membershipType || item.channelType)) {
            const norm = normalizeChannel(item)
            if (!dynamicChannels.find((dc) => dc.name === norm.name)) dynamicChannels.push(norm)
          }
        }
      })
    }
  })

  const displayTeams = sampleMode ? sampleTeams : dynamicTeams
  const displayChannels = sampleMode ? sampleChannels : dynamicChannels

  const handleCreateTeam = () => {
    onSendMessage(
      `Create a new team called "${createTeamForm.name}" with description "${createTeamForm.description}" and visibility ${createTeamForm.visibility}`
    )
    setTeamDialogOpen(false)
    setCreateTeamForm({ name: '', description: '', visibility: 'private' })
  }

  const handleCreateChannel = () => {
    onSendMessage(
      `Create a new channel called "${createChannelForm.name}" in team "${createChannelForm.team}" with description "${createChannelForm.description}"`
    )
    setChannelDialogOpen(false)
    setCreateChannelForm({ team: '', name: '', description: '' })
  }

  return (
    <div className="h-full flex flex-col">
      <Tabs defaultValue="teams" className="flex-1 flex flex-col">
        <div className="px-4 pt-4 flex items-center justify-between">
          <TabsList className="bg-secondary/50">
            <TabsTrigger value="teams">Teams</TabsTrigger>
            <TabsTrigger value="channels">Channels</TabsTrigger>
          </TabsList>
          <div className="flex gap-2">
            <Button size="sm" variant="outline" className="border-border/40 text-xs" onClick={() => onSendMessage('List all my teams')}>
              <HiOutlineArrowPath className={`w-3.5 h-3.5 mr-1 ${loading ? 'animate-spin' : ''}`} />
              Refresh
            </Button>
          </div>
        </div>

        <TabsContent value="teams" className="flex-1 overflow-hidden px-4 pb-4">
          <div className="flex items-center justify-between mb-3 mt-2">
            <p className="text-xs text-muted-foreground">{displayTeams.length} team(s)</p>
            <Dialog open={teamDialogOpen} onOpenChange={setTeamDialogOpen}>
              <DialogTrigger asChild>
                <Button size="sm" className="text-xs">
                  <HiOutlinePlusCircle className="w-3.5 h-3.5 mr-1" />
                  Create Team
                </Button>
              </DialogTrigger>
              <DialogContent className="glass-card border-border/40 max-w-md">
                <DialogHeader>
                  <DialogTitle>Create Team</DialogTitle>
                  <DialogDescription>Create a new Microsoft Team</DialogDescription>
                </DialogHeader>
                <div className="space-y-3 py-2">
                  <div>
                    <Label className="text-xs">Team Name</Label>
                    <Input placeholder="Project Alpha" value={createTeamForm.name} onChange={(e) => setCreateTeamForm((p) => ({ ...p, name: e.target.value }))} className="mt-1 bg-secondary/50 border-border/40" />
                  </div>
                  <div>
                    <Label className="text-xs">Description</Label>
                    <Textarea placeholder="Team purpose..." value={createTeamForm.description} onChange={(e) => setCreateTeamForm((p) => ({ ...p, description: e.target.value }))} rows={2} className="mt-1 bg-secondary/50 border-border/40" />
                  </div>
                  <div>
                    <Label className="text-xs">Visibility</Label>
                    <Select value={createTeamForm.visibility} onValueChange={(v) => setCreateTeamForm((p) => ({ ...p, visibility: v }))}>
                      <SelectTrigger className="mt-1 bg-secondary/50 border-border/40">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="private">Private</SelectItem>
                        <SelectItem value="public">Public</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <DialogFooter>
                  <Button variant="outline" onClick={() => setTeamDialogOpen(false)} className="border-border/40">Cancel</Button>
                  <Button onClick={handleCreateTeam} disabled={loading || !createTeamForm.name}>
                    {loading && <HiOutlineArrowPath className="w-3.5 h-3.5 animate-spin mr-1" />}
                    Create
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          </div>
          <ScrollArea className="h-[calc(100%-40px)]">
            {displayTeams.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {displayTeams.map((team: any, i: number) => (
                  <div key={team?.id ?? i} className="glass-card glass-card-hover rounded-xl p-4 transition-all duration-200">
                    <div className="flex items-start justify-between mb-2">
                      <div className="flex items-center gap-2">
                        <div className="w-8 h-8 rounded-lg bg-primary/15 flex items-center justify-center">
                          <HiOutlineBuildingOffice className="w-4 h-4 text-primary" />
                        </div>
                        <div>
                          <h4 className="text-sm font-semibold text-foreground">{team?.name ?? 'Unknown'}</h4>
                          <p className="text-[10px] text-muted-foreground">{team?.id ?? ''}</p>
                        </div>
                      </div>
                      <Badge variant="outline" className="text-[10px]">
                        {team?.visibility === 'private' ? <HiOutlineLockClosed className="w-3 h-3 mr-1" /> : <HiOutlineGlobeAlt className="w-3 h-3 mr-1" />}
                        {team?.visibility ?? 'unknown'}
                      </Badge>
                    </div>
                    {(team?.channels || team?.members) && (
                      <div className="flex items-center gap-3 mt-3 pt-2 border-t border-border/20">
                        {team.channels !== undefined && (
                          <span className="text-[10px] text-muted-foreground flex items-center gap-1">
                            <HiOutlineHashtag className="w-3 h-3" /> {team.channels} channels
                          </span>
                        )}
                        {team.members !== undefined && (
                          <span className="text-[10px] text-muted-foreground flex items-center gap-1">
                            <HiOutlineUsers className="w-3 h-3" /> {team.members} members
                          </span>
                        )}
                      </div>
                    )}
                    <div className="flex gap-2 mt-3">
                      <Button size="sm" variant="outline" className="text-[10px] h-7 border-border/40" onClick={() => onSendMessage(`List channels in team "${team?.name}"`)}>
                        Channels
                      </Button>
                      <Button size="sm" variant="outline" className="text-[10px] h-7 border-border/40" onClick={() => onSendMessage(`List members of team "${team?.name}"`)}>
                        Members
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-12">
                <HiOutlineBuildingOffice className="w-10 h-10 text-muted-foreground/30 mx-auto mb-3" />
                <p className="text-sm text-muted-foreground">No teams loaded</p>
                <p className="text-xs text-muted-foreground mt-1">Click Refresh or enable Sample Data</p>
              </div>
            )}
          </ScrollArea>
        </TabsContent>

        <TabsContent value="channels" className="flex-1 overflow-hidden px-4 pb-4">
          <div className="flex items-center justify-between mb-3 mt-2">
            <p className="text-xs text-muted-foreground">{displayChannels.length} channel(s)</p>
            <Dialog open={channelDialogOpen} onOpenChange={setChannelDialogOpen}>
              <DialogTrigger asChild>
                <Button size="sm" className="text-xs">
                  <HiOutlinePlusCircle className="w-3.5 h-3.5 mr-1" />
                  Create Channel
                </Button>
              </DialogTrigger>
              <DialogContent className="glass-card border-border/40 max-w-md">
                <DialogHeader>
                  <DialogTitle>Create Channel</DialogTitle>
                  <DialogDescription>Create a new channel in a team</DialogDescription>
                </DialogHeader>
                <div className="space-y-3 py-2">
                  <div>
                    <Label className="text-xs">Team Name</Label>
                    <Input placeholder="Engineering" value={createChannelForm.team} onChange={(e) => setCreateChannelForm((p) => ({ ...p, team: e.target.value }))} className="mt-1 bg-secondary/50 border-border/40" />
                  </div>
                  <div>
                    <Label className="text-xs">Channel Name</Label>
                    <Input placeholder="design-review" value={createChannelForm.name} onChange={(e) => setCreateChannelForm((p) => ({ ...p, name: e.target.value }))} className="mt-1 bg-secondary/50 border-border/40" />
                  </div>
                  <div>
                    <Label className="text-xs">Description</Label>
                    <Textarea placeholder="Channel for..." value={createChannelForm.description} onChange={(e) => setCreateChannelForm((p) => ({ ...p, description: e.target.value }))} rows={2} className="mt-1 bg-secondary/50 border-border/40" />
                  </div>
                </div>
                <DialogFooter>
                  <Button variant="outline" onClick={() => setChannelDialogOpen(false)} className="border-border/40">Cancel</Button>
                  <Button onClick={handleCreateChannel} disabled={loading || !createChannelForm.team || !createChannelForm.name}>
                    {loading && <HiOutlineArrowPath className="w-3.5 h-3.5 animate-spin mr-1" />}
                    Create
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          </div>
          <ScrollArea className="h-[calc(100%-40px)]">
            {displayChannels.length > 0 ? (
              <div className="space-y-2">
                {displayChannels.map((ch: any, i: number) => (
                  <div key={ch?.id ?? i} className="glass-card glass-card-hover rounded-xl p-3 flex items-center justify-between transition-all duration-200">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-lg bg-accent/15 flex items-center justify-center">
                        <HiOutlineHashtag className="w-4 h-4 text-accent" />
                      </div>
                      <div>
                        <h4 className="text-sm font-medium text-foreground">{ch?.name ?? 'Unknown'}</h4>
                        <p className="text-[10px] text-muted-foreground">{ch?.team ?? ''} {ch?.description ? `- ${ch.description}` : ''}</p>
                      </div>
                    </div>
                    <Badge variant="outline" className="text-[10px]">{ch?.type ?? 'standard'}</Badge>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-12">
                <HiOutlineHashtag className="w-10 h-10 text-muted-foreground/30 mx-auto mb-3" />
                <p className="text-sm text-muted-foreground">No channels loaded</p>
                <p className="text-xs text-muted-foreground mt-1">Click Refresh or enable Sample Data</p>
              </div>
            )}
          </ScrollArea>
        </TabsContent>
      </Tabs>
    </div>
  )
}

// ==================== USERS VIEW ====================
function UsersView({
  onSendMessage,
  loading,
  sampleMode,
  chatMessages,
}: {
  onSendMessage: (msg: string) => void
  loading: boolean
  sampleMode: boolean
  chatMessages: ChatMessage[]
}) {
  const [searchQuery, setSearchQuery] = useState('')
  const [addMemberForm, setAddMemberForm] = useState({ team: '', email: '' })
  const [addMemberOpen, setAddMemberOpen] = useState(false)

  const sampleUsers = [
    { displayName: 'Alice Johnson', email: 'alice@company.com', role: 'Owner', department: 'Engineering' },
    { displayName: 'Bob Smith', email: 'bob@company.com', role: 'Member', department: 'Marketing' },
    { displayName: 'Carol Davis', email: 'carol@company.com', role: 'Owner', department: 'Product' },
    { displayName: 'David Lee', email: 'david@company.com', role: 'Member', department: 'Sales' },
    { displayName: 'Eve Martinez', email: 'eve@company.com', role: 'Guest', department: 'External' },
  ]

  // Extract dynamic users from chat messages using flexible extraction
  const dynamicUsers: ReturnType<typeof normalizeUser>[] = []
  chatMessages.forEach((msg) => {
    if (msg.role === 'assistant' && msg.data) {
      const extracted = findArraysInData(msg.data)
      const allUsers = [...extracted.users, ...extracted.members]
      allUsers.forEach((u: any) => {
        const norm = normalizeUser(u)
        if (norm.email && !dynamicUsers.find((du) => du.email === norm.email)) {
          dynamicUsers.push(norm)
        } else if (!norm.email && norm.displayName !== 'Unknown' && !dynamicUsers.find((du) => du.displayName === norm.displayName)) {
          dynamicUsers.push(norm)
        }
      })
      // Also check if the data itself looks like a user array (generic)
      if (extracted.generic.length > 0) {
        extracted.generic.forEach((item: any) => {
          if (item && typeof item === 'object' && (item.displayName || item.email || item.userPrincipalName || item.mail)) {
            const norm = normalizeUser(item)
            if (!dynamicUsers.find((du) => du.email === norm.email && du.displayName === norm.displayName)) {
              dynamicUsers.push(norm)
            }
          }
        })
      }
    }
  })

  const displayUsers = sampleMode ? sampleUsers.map(u => ({ ...u, id: u.email })) : dynamicUsers
  const filteredUsers = displayUsers.filter((u: any) => {
    const q = searchQuery.toLowerCase()
    return (
      (u?.displayName ?? '').toLowerCase().includes(q) ||
      (u?.email ?? '').toLowerCase().includes(q) ||
      (u?.department ?? '').toLowerCase().includes(q)
    )
  })

  const handleAddMember = () => {
    onSendMessage(`Add user ${addMemberForm.email} to team "${addMemberForm.team}"`)
    setAddMemberOpen(false)
    setAddMemberForm({ team: '', email: '' })
  }

  return (
    <div className="h-full flex flex-col p-4">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-3">
          <h3 className="text-sm font-semibold text-foreground">Users & Members</h3>
          <Badge variant="secondary" className="text-[10px]">{filteredUsers.length}</Badge>
        </div>
        <div className="flex gap-2">
          <Button size="sm" variant="outline" className="border-border/40 text-xs" onClick={() => onSendMessage('List all users in my organization')} disabled={loading}>
            <HiOutlineArrowPath className={`w-3.5 h-3.5 mr-1 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
          <Dialog open={addMemberOpen} onOpenChange={setAddMemberOpen}>
            <DialogTrigger asChild>
              <Button size="sm" className="text-xs">
                <HiOutlinePlusCircle className="w-3.5 h-3.5 mr-1" />
                Add Member
              </Button>
            </DialogTrigger>
            <DialogContent className="glass-card border-border/40 max-w-md">
              <DialogHeader>
                <DialogTitle>Add Team Member</DialogTitle>
                <DialogDescription>Add a user to a Microsoft Team</DialogDescription>
              </DialogHeader>
              <div className="space-y-3 py-2">
                <div>
                  <Label className="text-xs">Team Name</Label>
                  <Input placeholder="Engineering" value={addMemberForm.team} onChange={(e) => setAddMemberForm((p) => ({ ...p, team: e.target.value }))} className="mt-1 bg-secondary/50 border-border/40" />
                </div>
                <div>
                  <Label className="text-xs">Member Email</Label>
                  <Input type="email" placeholder="user@company.com" value={addMemberForm.email} onChange={(e) => setAddMemberForm((p) => ({ ...p, email: e.target.value }))} className="mt-1 bg-secondary/50 border-border/40" />
                </div>
              </div>
              <DialogFooter>
                <Button variant="outline" onClick={() => setAddMemberOpen(false)} className="border-border/40">Cancel</Button>
                <Button onClick={handleAddMember} disabled={loading || !addMemberForm.team || !addMemberForm.email}>
                  {loading && <HiOutlineArrowPath className="w-3.5 h-3.5 animate-spin mr-1" />}
                  Add
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      <Input
        placeholder="Search users by name, email, or department..."
        value={searchQuery}
        onChange={(e) => setSearchQuery(e.target.value)}
        className="mb-3 bg-secondary/50 border-border/40 text-sm"
      />

      <ScrollArea className="flex-1">
        {filteredUsers.length > 0 ? (
          <Table>
            <TableHeader>
              <TableRow className="border-border/40 hover:bg-transparent">
                <TableHead className="text-xs text-muted-foreground">Name</TableHead>
                <TableHead className="text-xs text-muted-foreground">Email</TableHead>
                <TableHead className="text-xs text-muted-foreground">Role</TableHead>
                <TableHead className="text-xs text-muted-foreground">Department</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredUsers.map((user: any, i: number) => (
                <TableRow key={user?.email ?? i} className="border-border/20 hover:bg-secondary/30">
                  <TableCell className="text-sm font-medium">
                    <div className="flex items-center gap-2">
                      <div className="w-7 h-7 rounded-full bg-primary/15 flex items-center justify-center text-primary text-xs font-bold">
                        {(user?.displayName ?? 'U').charAt(0)}
                      </div>
                      {user?.displayName ?? 'Unknown'}
                    </div>
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground">{user?.email ?? '--'}</TableCell>
                  <TableCell>
                    <Badge
                      variant={user?.role === 'Owner' ? 'default' : user?.role === 'Guest' ? 'outline' : 'secondary'}
                      className="text-[10px]"
                    >
                      {user?.role ?? 'Member'}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground">{user?.department ?? '--'}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        ) : (
          <div className="text-center py-12">
            <HiOutlineUsers className="w-10 h-10 text-muted-foreground/30 mx-auto mb-3" />
            <p className="text-sm text-muted-foreground">No users found</p>
            <p className="text-xs text-muted-foreground mt-1">
              {searchQuery ? 'Try a different search term' : 'Click Refresh or enable Sample Data'}
            </p>
          </div>
        )}
      </ScrollArea>
    </div>
  )
}

// ==================== MEETINGS VIEW ====================
function MeetingsView({
  onSendMessage,
  loading,
  sampleMode,
  chatMessages,
}: {
  onSendMessage: (msg: string) => void
  loading: boolean
  sampleMode: boolean
  chatMessages: ChatMessage[]
}) {
  const [meetingForm, setMeetingForm] = useState({ subject: '', attendees: '', date: '', time: '' })

  const sampleMeetings = [
    { subject: 'Sprint Planning', date: '2026-03-01', time: '10:00 AM', attendees: 'alice@co.com, bob@co.com', join_url: '#', meeting_id: 'meet001' },
    { subject: 'Design Review', date: '2026-03-02', time: '2:00 PM', attendees: 'carol@co.com', join_url: '#', meeting_id: 'meet002' },
    { subject: 'All Hands', date: '2026-03-05', time: '9:00 AM', attendees: 'team@co.com', join_url: '#', meeting_id: 'meet003' },
  ]

  // Extract dynamic meetings from chat messages using flexible extraction
  const dynamicMeetings: any[] = []
  chatMessages.forEach((msg) => {
    if (msg.role === 'assistant' && msg.data) {
      const extracted = findArraysInData(msg.data)
      extracted.meetings.forEach((m: any) => dynamicMeetings.push(m))
      // Also check if the data itself is a meeting
      if (msg.data?.meeting_id || msg.data?.meetingId || msg.data?.subject || msg.data?.joinUrl || msg.data?.join_url) {
        dynamicMeetings.push(msg.data)
      }
    }
  })

  const displayMeetings = sampleMode ? sampleMeetings : dynamicMeetings

  const handleCreateMeeting = () => {
    if (!meetingForm.subject) return
    onSendMessage(
      `Create a meeting called "${meetingForm.subject}" on ${meetingForm.date || 'today'} at ${meetingForm.time || '10:00 AM'} with attendees: ${meetingForm.attendees || 'me'}`
    )
    setMeetingForm({ subject: '', attendees: '', date: '', time: '' })
  }

  return (
    <div className="h-full flex flex-col p-4">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-sm font-semibold text-foreground flex items-center gap-2">
          <HiOutlineVideoCamera className="w-4 h-4 text-primary" />
          Meetings
        </h3>
        <Button size="sm" variant="outline" className="border-border/40 text-xs" onClick={() => onSendMessage('List all my upcoming meetings')} disabled={loading}>
          <HiOutlineArrowPath className={`w-3.5 h-3.5 mr-1 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </Button>
      </div>

      {/* Create Meeting Form */}
      <Card className="glass-card border-border/40 mb-4">
        <CardHeader className="pb-3">
          <CardTitle className="text-sm flex items-center gap-2">
            <HiOutlineCalendarDays className="w-4 h-4 text-primary" />
            Schedule New Meeting
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div>
            <Label className="text-xs">Subject</Label>
            <Input
              placeholder="Sprint Planning"
              value={meetingForm.subject}
              onChange={(e) => setMeetingForm((p) => ({ ...p, subject: e.target.value }))}
              className="mt-1 bg-secondary/50 border-border/40 text-sm"
            />
          </div>
          <div>
            <Label className="text-xs">Attendees (comma-separated emails)</Label>
            <Input
              placeholder="alice@co.com, bob@co.com"
              value={meetingForm.attendees}
              onChange={(e) => setMeetingForm((p) => ({ ...p, attendees: e.target.value }))}
              className="mt-1 bg-secondary/50 border-border/40 text-sm"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label className="text-xs">Date</Label>
              <Input
                type="date"
                value={meetingForm.date}
                onChange={(e) => setMeetingForm((p) => ({ ...p, date: e.target.value }))}
                className="mt-1 bg-secondary/50 border-border/40 text-sm"
              />
            </div>
            <div>
              <Label className="text-xs">Time</Label>
              <Input
                type="time"
                value={meetingForm.time}
                onChange={(e) => setMeetingForm((p) => ({ ...p, time: e.target.value }))}
                className="mt-1 bg-secondary/50 border-border/40 text-sm"
              />
            </div>
          </div>
          <Button onClick={handleCreateMeeting} disabled={loading || !meetingForm.subject} className="w-full">
            {loading ? (
              <HiOutlineArrowPath className="w-4 h-4 animate-spin mr-2" />
            ) : (
              <HiOutlineCalendarDays className="w-4 h-4 mr-2" />
            )}
            Schedule Meeting
          </Button>
        </CardContent>
      </Card>

      {/* Meetings List */}
      <div className="mb-2">
        <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
          {sampleMode ? 'Upcoming Meetings' : 'Meetings'}
        </h4>
      </div>
      <ScrollArea className="flex-1">
        {displayMeetings.length > 0 ? (
          <div className="space-y-2">
            {displayMeetings.map((meeting: any, i: number) => (
              <div key={meeting?.meeting_id ?? i} className="glass-card glass-card-hover rounded-xl p-4 transition-all duration-200">
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-lg bg-[hsl(45,90%,50%)]/15 flex items-center justify-center">
                      <HiOutlineVideoCamera className="w-5 h-5 text-[hsl(45,90%,50%)]" />
                    </div>
                    <div>
                      <h4 className="text-sm font-semibold text-foreground">{meeting?.subject ?? 'Untitled Meeting'}</h4>
                      <p className="text-[10px] text-muted-foreground">
                        {meeting?.date ?? ''} {meeting?.time ? `at ${meeting.time}` : ''}
                      </p>
                    </div>
                  </div>
                  {meeting?.join_url && meeting.join_url !== '#' && (
                    <a
                      href={meeting.join_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs text-primary hover:underline"
                    >
                      Join
                    </a>
                  )}
                </div>
                {meeting?.attendees && (
                  <p className="text-[10px] text-muted-foreground mt-2 flex items-center gap-1">
                    <HiOutlineUsers className="w-3 h-3" />
                    {meeting.attendees}
                  </p>
                )}
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-12">
            <HiOutlineVideoCamera className="w-10 h-10 text-muted-foreground/30 mx-auto mb-3" />
            <p className="text-sm text-muted-foreground">No meetings found</p>
            <p className="text-xs text-muted-foreground mt-1">Schedule a meeting or enable Sample Data</p>
          </div>
        )}
      </ScrollArea>
    </div>
  )
}

// ==================== STATUS BANNER ====================
function StatusBanner({ message, type, onDismiss }: { message: string; type: 'success' | 'error' | 'info'; onDismiss: () => void }) {
  return (
    <div className={`flex items-center justify-between px-4 py-2 text-xs ${type === 'success' ? 'bg-accent/15 text-accent' : type === 'error' ? 'bg-destructive/15 text-destructive' : 'bg-primary/15 text-primary'}`}>
      <div className="flex items-center gap-2">
        {type === 'success' && <HiOutlineCheckCircle className="w-4 h-4" />}
        {type === 'error' && <HiOutlineExclamationCircle className="w-4 h-4" />}
        {type === 'info' && <HiOutlineInformationCircle className="w-4 h-4" />}
        <span>{message}</span>
      </div>
      <button onClick={onDismiss} className="p-0.5 hover:opacity-70">
        <FiX className="w-3.5 h-3.5" />
      </button>
    </div>
  )
}

// ==================== MOBILE NAV ====================
function MobileNav({
  currentView,
  setCurrentView,
}: {
  currentView: ViewType
  setCurrentView: (v: ViewType) => void
}) {
  const items: { id: ViewType; icon: React.ReactNode; label: string }[] = [
    { id: 'dashboard', icon: <HiOutlineSquares2X2 className="w-5 h-5" />, label: 'Home' },
    { id: 'messages', icon: <HiOutlineChatBubbleLeftRight className="w-5 h-5" />, label: 'Msgs' },
    { id: 'channels', icon: <HiOutlineHashtag className="w-5 h-5" />, label: 'Teams' },
    { id: 'users', icon: <HiOutlineUsers className="w-5 h-5" />, label: 'Users' },
    { id: 'meetings', icon: <HiOutlineVideoCamera className="w-5 h-5" />, label: 'Meet' },
  ]

  return (
    <div className="md:hidden fixed bottom-0 left-0 right-0 z-50 glass-card border-t border-border/40 flex items-center justify-around py-2 px-1">
      {items.map((item) => (
        <button
          key={item.id}
          onClick={() => setCurrentView(item.id)}
          className={`flex flex-col items-center gap-0.5 px-2 py-1 rounded-lg transition-colors ${currentView === item.id ? 'text-primary' : 'text-muted-foreground'}`}
        >
          {item.icon}
          <span className="text-[9px]">{item.label}</span>
        </button>
      ))}
    </div>
  )
}

// ==================== MAIN PAGE ====================
export default function Page() {
  const [currentView, setCurrentView] = useState<ViewType>('dashboard')
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const [sampleMode, setSampleMode] = useState(false)
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([])
  const [loading, setLoading] = useState(false)
  const [activeAgentId, setActiveAgentId] = useState<string | null>(null)
  const [sessionId, setSessionId] = useState('')
  const [statusBanner, setStatusBanner] = useState<{ message: string; type: 'success' | 'error' | 'info' } | null>(null)
  const [quickActionType, setQuickActionType] = useState<'message' | 'channel' | 'meeting' | 'team' | 'member' | 'users' | null>(null)
  const [quickActionOpen, setQuickActionOpen] = useState(false)

  const [stats, setStats] = useState<typeof SAMPLE_STATS | null>(null)
  const [activity, setActivity] = useState<typeof SAMPLE_ACTIVITY>([])

  useEffect(() => {
    setSessionId(generateId())
  }, [])

  const sendMessage = useCallback(
    async (message: string) => {
      if (!message.trim() || loading) return

      const userMsg: ChatMessage = {
        id: generateId(),
        role: 'user',
        content: message,
        timestamp: getTimeString(),
      }
      setChatMessages((prev) => [...prev, userMsg])
      setLoading(true)
      setActiveAgentId(MANAGER_AGENT_ID)
      setStatusBanner(null)

      try {
        const result = await callAIAgent(message, MANAGER_AGENT_ID, { session_id: sessionId })

        if (result.success) {
          const innerResult = result?.response?.result ?? {}
          const responseText = innerResult?.response ?? result?.response?.message ?? 'Action completed.'
          const actionPerformed = innerResult?.action_performed ?? ''
          const dataStr = innerResult?.data
          const status = innerResult?.status ?? 'success'

          let parsedData: any = {}
          try {
            const rawParsed = typeof dataStr === 'string' ? JSON.parse(dataStr) : (dataStr ?? {})
            parsedData = deepParseJSON(rawParsed)
          } catch {
            // If data parsing fails, try to extract from responseText itself
            try {
              if (typeof dataStr === 'string' && dataStr.length > 0) {
                parsedData = deepParseJSON(dataStr)
              }
            } catch {
              parsedData = {}
            }
          }
          // Also try to parse the response text if parsedData is empty
          if (parsedData && typeof parsedData === 'object' && Object.keys(parsedData).length === 0) {
            try {
              const fromResponse = deepParseJSON(responseText)
              if (fromResponse && typeof fromResponse === 'object') {
                parsedData = fromResponse
              }
            } catch { /* ignore */ }
          }

          const assistantMsg: ChatMessage = {
            id: generateId(),
            role: 'assistant',
            content: responseText,
            timestamp: getTimeString(),
            action: actionPerformed,
            status,
            data: parsedData,
          }
          setChatMessages((prev) => [...prev, assistantMsg])

          // Update activity
          setActivity((prev) => [
            { id: generateId(), text: responseText.slice(0, 80), time: 'Just now', type: actionPerformed.includes('message') ? 'message' : actionPerformed.includes('channel') ? 'channel' : actionPerformed.includes('meeting') ? 'meeting' : 'user' },
            ...prev.slice(0, 9),
          ])

          setStatusBanner({ message: responseText.slice(0, 100), type: status === 'success' ? 'success' : 'error' })
        } else {
          const errorText = result?.error ?? result?.response?.message ?? 'An error occurred'
          const assistantMsg: ChatMessage = {
            id: generateId(),
            role: 'assistant',
            content: errorText,
            timestamp: getTimeString(),
            status: 'error',
          }
          setChatMessages((prev) => [...prev, assistantMsg])
          setStatusBanner({ message: errorText, type: 'error' })
        }
      } catch (err) {
        const errorText = err instanceof Error ? err.message : 'Network error'
        const assistantMsg: ChatMessage = {
          id: generateId(),
          role: 'assistant',
          content: errorText,
          timestamp: getTimeString(),
          status: 'error',
        }
        setChatMessages((prev) => [...prev, assistantMsg])
        setStatusBanner({ message: errorText, type: 'error' })
      } finally {
        setLoading(false)
        setActiveAgentId(null)
      }
    },
    [loading, sessionId]
  )

  const handleQuickAction = (type: 'message' | 'channel' | 'meeting' | 'team' | 'member' | 'users') => {
    if (type === 'users') {
      sendMessage('List all users in my organization')
      return
    }
    setQuickActionType(type)
    setQuickActionOpen(true)
  }

  const handleQuickActionSubmit = (msg: string) => {
    setQuickActionOpen(false)
    sendMessage(msg)
  }

  // Apply sample data
  useEffect(() => {
    if (sampleMode) {
      setChatMessages(SAMPLE_MESSAGES)
      setStats(SAMPLE_STATS)
      setActivity(SAMPLE_ACTIVITY)
    } else {
      setChatMessages([])
      setStats(null)
      setActivity([])
    }
  }, [sampleMode])

  const renderMainContent = () => {
    switch (currentView) {
      case 'dashboard':
        return (
          <div className="flex h-full">
            {/* Chat - 60% */}
            <div className="flex-[3] border-r border-border/40 min-w-0">
              <ChatInterface
                messages={chatMessages}
                onSendMessage={sendMessage}
                loading={loading}
                activeAgentId={activeAgentId}
              />
            </div>
            {/* Dashboard panel - 40% */}
            <div className="flex-[2] min-w-0 hidden md:block">
              <DashboardPanel
                sampleMode={sampleMode}
                stats={stats}
                activity={activity}
                onQuickAction={handleQuickAction}
                loading={loading}
              />
            </div>
          </div>
        )
      case 'messages':
        return (
          <MessagesView
            onSendMessage={sendMessage}
            loading={loading}
            sampleMode={sampleMode}
          />
        )
      case 'channels':
        return (
          <ChannelsTeamsView
            onSendMessage={sendMessage}
            loading={loading}
            sampleMode={sampleMode}
            chatMessages={chatMessages}
          />
        )
      case 'users':
        return (
          <UsersView
            onSendMessage={sendMessage}
            loading={loading}
            sampleMode={sampleMode}
            chatMessages={chatMessages}
          />
        )
      case 'meetings':
        return (
          <MeetingsView
            onSendMessage={sendMessage}
            loading={loading}
            sampleMode={sampleMode}
            chatMessages={chatMessages}
          />
        )
      default:
        return null
    }
  }

  return (
    <ErrorBoundary>
      <div className="min-h-screen bg-background text-foreground flex flex-col">
        {/* Status Banner */}
        {statusBanner && (
          <StatusBanner
            message={statusBanner.message}
            type={statusBanner.type}
            onDismiss={() => setStatusBanner(null)}
          />
        )}

        {/* Top Bar */}
        <div className="flex items-center justify-between px-4 py-2 border-b border-border/40 md:hidden">
          <div className="flex items-center gap-2">
            <HiOutlineCommandLine className="w-5 h-5 text-primary" />
            <h1 className="text-sm font-bold">Teams Command Center</h1>
          </div>
          <div className="flex items-center gap-2">
            <Label htmlFor="sample-mobile" className="text-[10px] text-muted-foreground">Sample</Label>
            <Switch id="sample-mobile" checked={sampleMode} onCheckedChange={setSampleMode} />
          </div>
        </div>

        <div className="flex flex-1 overflow-hidden">
          {/* Sidebar - desktop */}
          <div className="hidden md:block border-r border-border/40">
            <Sidebar
              currentView={currentView}
              setCurrentView={setCurrentView}
              collapsed={sidebarCollapsed}
              setCollapsed={setSidebarCollapsed}
            />
          </div>

          {/* Main Area */}
          <div className="flex-1 flex flex-col overflow-hidden">
            {/* Desktop Header */}
            <div className="hidden md:flex items-center justify-between px-5 py-2.5 border-b border-border/40">
              <div className="flex items-center gap-2">
                <h2 className="text-sm font-semibold text-foreground capitalize">{currentView === 'channels' ? 'Channels & Teams' : currentView}</h2>
                {loading && (
                  <Badge variant="outline" className="text-[10px] border-primary/30 text-primary">
                    <HiOutlineArrowPath className="w-3 h-3 mr-1 animate-spin" />
                    Working
                  </Badge>
                )}
              </div>
              <div className="flex items-center gap-3">
                <Label htmlFor="sample-toggle" className="text-xs text-muted-foreground cursor-pointer">Sample Data</Label>
                <Switch id="sample-toggle" checked={sampleMode} onCheckedChange={setSampleMode} />
              </div>
            </div>

            {/* Content */}
            <div className="flex-1 overflow-hidden pb-14 md:pb-0">
              {renderMainContent()}
            </div>
          </div>
        </div>

        {/* Mobile Nav */}
        <MobileNav currentView={currentView} setCurrentView={setCurrentView} />

        {/* Quick Action Modal */}
        <QuickActionModal
          type={quickActionType}
          open={quickActionOpen}
          onOpenChange={setQuickActionOpen}
          onSubmit={handleQuickActionSubmit}
          loading={loading}
        />

        {/* Agent Info Footer - Desktop */}
        <div className="hidden md:block border-t border-border/40 px-4 py-1.5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-1.5">
                <BiBot className="w-3.5 h-3.5 text-primary" />
                <span className="text-[10px] text-muted-foreground font-medium">Teams Command Manager</span>
                <div className="w-1.5 h-1.5 rounded-full bg-accent" />
              </div>
              <Separator orientation="vertical" className="h-3 bg-border/40" />
              {SUB_AGENTS.map((agent) => (
                <div key={agent.id} className="flex items-center gap-1">
                  <div className={`w-1.5 h-1.5 rounded-full ${activeAgentId === agent.id ? 'bg-primary animate-pulse' : 'bg-accent/50'}`} />
                  <span className="text-[9px] text-muted-foreground">{agent.name}</span>
                </div>
              ))}
            </div>
            <span className="text-[9px] text-muted-foreground">Session: {sessionId ? sessionId.slice(0, 8) : '---'}...</span>
          </div>
        </div>
      </div>
    </ErrorBoundary>
  )
}
