"use client";
import {
  Archive, ArrowLeft, ArrowRight, BadgeCheck, Bell, BellRing, BookOpen, Building2, CalendarDays, CalendarRange,
  Camera, ChartNoAxesColumnIncreasing, ChartSpline, CheckSquare, ChevronDown, CircleAlert, ClipboardCheck,
  Cog, Download, Upload, Droplets, Eye, EyeOff, FileInput, FileText, FolderArchive, FolderCheck, Footprints, Gauge, GripVertical, Inbox, KeyRound, Layers, LayoutDashboard,
  Lightbulb, ListChecks, ListTree, LoaderCircle, Lock, LogOut, Megaphone, Menu, MessageCircleWarning, Network, PanelLeftClose, PanelLeftOpen,
  Paperclip, Pencil, Percent, PieChart, Plus, QrCode, RefreshCw, Save, Search, SearchCheck, Send, Settings, ShieldAlert, ShieldCheck,
  Smartphone, Sparkles, Baby, Bone, Brain, Ear, Scissors, Scan, Microscope, Pill, Siren, Ribbon, Smile, Stethoscope, Utensils, HandHeart, Calculator, Monitor, Wrench, Shield, Landmark, Headset, ClipboardList, HeartPulse, Leaf, ShieldPlus, Sprout, Star, Target, TrendingUp, TriangleAlert, User, Users, UsersRound, Workflow, X
} from "lucide-react";

const map:Record<string,React.ComponentType<{size?:number;className?:string}>>={
  "layout-dashboard":LayoutDashboard,"pie-chart":PieChart,"check-square":CheckSquare,"inbox":Inbox,
  "calendar-range":CalendarRange,"file-input":FileInput,"send":Send,"calendar-days":CalendarDays,
  "clipboard-search":Search,"clipboard-check":ClipboardCheck,"chart-no-axes-column-increasing":ChartNoAxesColumnIncreasing,
  "list-checks":ListChecks,"list-tree":ListTree,"circle-alert":CircleAlert,"shield-alert":ShieldAlert,"workflow":Workflow,
  "triangle-alert":TriangleAlert,"lightbulb":Lightbulb,"badge-check":BadgeCheck,"folder-check":FolderCheck,
  "folder-archive":FolderArchive,"search-check":SearchCheck,"chart-spline":ChartSpline,"trending-up":TrendingUp,
  "megaphone":Megaphone,"message-circle-warning":MessageCircleWarning,"users":Users,"users-round":UsersRound,
  "building-2":Building2,"key-round":KeyRound,"settings":Settings,"menu":Menu,"x":X,"bell":Bell,
  "bell-ring":BellRing,"logout":LogOut,"chevron-down":ChevronDown,"search":Search,"plus":Plus,
  "pencil":Pencil,"file-text":FileText,"save":Save,"shield-check":ShieldCheck,"camera":Camera,
  "paperclip":Paperclip,"panel-left-close":PanelLeftClose,"panel-left-open":PanelLeftOpen,"arrow-left":ArrowLeft,
  "archive":Archive,"sparkles":Sparkles,"target":Target,"gauge":Gauge,"network":Network,"footprints":Footprints,
  "book-open":BookOpen,"cog":Cog,"refresh-cw":RefreshCw,"sprout":Sprout,"smartphone":Smartphone,"eye":Eye,"layers":Layers,
  "grip-vertical":GripVertical,"eye-off":EyeOff,"user":User,"lock":Lock,"loader-circle":LoaderCircle,"arrow-right":ArrowRight,
  "baby":Baby,"bone":Bone,"brain":Brain,"ear":Ear,"scissors":Scissors,"scan":Scan,"microscope":Microscope,"pill":Pill,"siren":Siren,"ribbon":Ribbon,"smile":Smile,"stethoscope":Stethoscope,"utensils":Utensils,"hand-heart":HandHeart,"calculator":Calculator,"monitor":Monitor,"wrench":Wrench,"shield":Shield,"landmark":Landmark,"headset":Headset,"clipboard-list":ClipboardList,"heart-pulse":HeartPulse,"leaf":Leaf,"shield-plus":ShieldPlus,"download":Download,"upload":Upload,"qr-code":QrCode,"droplets":Droplets,"star":Star,"percent":Percent
};

export function Icon({name,size=18,className}:{name:string;size?:number;className?:string}){
  const C=map[name]||FileText;
  return <C size={size} className={className}/>;
}
