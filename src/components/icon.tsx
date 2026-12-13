"use client";
import {
  Archive, ArrowLeft, ArrowRight, BadgeCheck, Bell, BellRing, BookOpen, Building2, CalendarDays, CalendarRange,
  Camera, ChartNoAxesColumnIncreasing, ChartSpline, CheckSquare, ChevronDown, CircleAlert, ClipboardCheck,
  Cog, Download, Upload, Droplets, Eye, EyeOff, FileInput, FileText, FolderArchive, FolderCheck, Footprints, Gauge, GripVertical, Inbox, KeyRound, Layers, LayoutDashboard,
  Lightbulb, ListChecks, ListTree, LoaderCircle, Lock, LogOut, Megaphone, Menu, MessageCircleWarning, Network, PanelLeftClose, PanelLeftOpen,
  Paperclip, Pencil, Percent, PieChart, Plus, QrCode, RefreshCw, Save, Search, SearchCheck, Send, Settings, ShieldAlert, ShieldCheck,
  Smartphone, Sparkles, Baby, Bone, Brain, Ear, Scissors, Scan, Microscope, Pill, Siren, Ribbon, Smile, Stethoscope, Utensils, HandHeart, Calculator, Monitor, Wrench, Shield, Landmark, Headset, ClipboardList, HeartPulse, Leaf, ShieldPlus, Sprout, Star, Target, TrendingUp, TriangleAlert, User, Users, UsersRound, Workflow, X
} from "lucide-react";

// Icon y khoa lucide không có: thai phụ, răng, dạ dày (cùng phong cách nét 2px, bo tròn).
function Svg({size=18,className,children}:{size?:number;className?:string;children:React.ReactNode}){
  return <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">{children}</svg>;
}
const Pregnant=(p:{size?:number;className?:string})=><Svg {...p}><circle cx="10" cy="4" r="2"/><path d="M10 7c-2 0-3 1.500-3 3.500V14h2"/><path d="M10 7c2.500 0 5 1.500 5 5s-1.500 4-3.500 4"/><path d="M9 14v7M12.500 16v5"/></Svg>;
// Huy hiệu tròn có hình người giơ tay (gợi biểu trưng ngành bảo hiểm xã hội), vẽ đơn giản cùng nét 2px, không sao chép biểu trưng chính thức.
const InsuranceBadge=(p:{size?:number;className?:string})=><Svg {...p}><circle cx="12" cy="12" r="10"/><circle cx="12" cy="8" r="1.500"/><path d="M7.500 7.500 12 13l4.500-5.500"/><path d="M12 13v4.500"/></Svg>;
const Tooth=(p:{size?:number;className?:string})=><Svg {...p}><path d="M7 3C4.500 3 3 5 3 7.500c0 2 1 3 1.500 5C5 14.700 5.200 21 7 21c1.600 0 1.500-5 3-5h4c1.500 0 1.400 5 3 5 1.800 0 2-6.300 2.500-8.500.5-2 1.500-3 1.500-5C21 5 19.500 3 17 3c-1.800 0-2.800 1-5 1S8.800 3 7 3z"/></Svg>;
const Stomach=(p:{size?:number;className?:string})=><Svg {...p}><path d="M9 2v4c0 1.500-.5 2.200-1.500 3.500C6 11.500 5 13 5 15.500 5 19 8 21.500 11.500 21.500c4.500 0 7.500-2.500 7.500-6 0-2-1-3-2.500-3-1.800 0-2.500 1.200-4 1.200-1.500 0-2.500-.8-2.500-3V6"/><path d="M12 2v4"/></Svg>;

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
  "insurance-badge":InsuranceBadge,"baby":Baby,"pregnant":Pregnant,"tooth":Tooth,"stomach":Stomach,"bone":Bone,"brain":Brain,"ear":Ear,"scissors":Scissors,"scan":Scan,"microscope":Microscope,"pill":Pill,"siren":Siren,"ribbon":Ribbon,"smile":Smile,"stethoscope":Stethoscope,"utensils":Utensils,"hand-heart":HandHeart,"calculator":Calculator,"monitor":Monitor,"wrench":Wrench,"shield":Shield,"landmark":Landmark,"headset":Headset,"clipboard-list":ClipboardList,"heart-pulse":HeartPulse,"leaf":Leaf,"shield-plus":ShieldPlus,"download":Download,"upload":Upload,"qr-code":QrCode,"droplets":Droplets,"star":Star,"percent":Percent
};

export function Icon({name,size=18,className}:{name:string;size?:number;className?:string}){
  const C=map[name]||FileText;
  return <C size={size} className={className}/>;
}
