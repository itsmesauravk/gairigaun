import {
  ArrowRight,
  ArrowUp,
  ArrowUpRight,
  Calendar,
  CalendarDays,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  Copy,
  CreditCard,
  Eye,
  EyeOff,
  Flower2,
  Leaf,
  LoaderCircle,
  Mail,
  MapPin,
  Menu,
  MessageCircle,
  Minus,
  Mountain,
  Navigation,
  Pencil,
  Phone,
  Play,
  Plus,
  Quote,
  RotateCcw,
  Save,
  Send,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Star,
  Sun,
  Tent,
  Trash2,
  Trees,
  Users,
  UtensilsCrossed,
  Volume2,
  VolumeX,
  Wallet,
  X,
  type LucideIcon,
  type LucideProps,
} from "lucide-react";

function withDefaults(Icon: LucideIcon, displayName: string) {
  function IconComponent({ strokeWidth = 1.5, ...props }: LucideProps) {
    return <Icon aria-hidden="true" strokeWidth={strokeWidth} {...props} />;
  }
  IconComponent.displayName = displayName;
  return IconComponent;
}

export const ArrowRightIcon = withDefaults(ArrowRight, "ArrowRightIcon");
export const ArrowUpIcon = withDefaults(ArrowUp, "ArrowUpIcon");
export const ArrowUpRightIcon = withDefaults(ArrowUpRight, "ArrowUpRightIcon");
export const LeafIcon = withDefaults(Leaf, "LeafIcon");
export const FlowerIcon = withDefaults(Flower2, "FlowerIcon");
export const MenuIcon = withDefaults(Menu, "MenuIcon");
export const CloseIcon = withDefaults(X, "CloseIcon");
export const CalendarIcon = withDefaults(Calendar, "CalendarIcon");
export const CalendarDaysIcon = withDefaults(CalendarDays, "CalendarDaysIcon");
export const GuestsIcon = withDefaults(Users, "GuestsIcon");
export const MapPinIcon = withDefaults(MapPin, "MapPinIcon");
export const PhoneIcon = withDefaults(Phone, "PhoneIcon");
export const MailIcon = withDefaults(Mail, "MailIcon");
export const EyeIcon = withDefaults(Eye, "EyeIcon");
export const EyeOffIcon = withDefaults(EyeOff, "EyeOffIcon");
export const StarIcon = withDefaults(Star, "StarIcon");
export const ChevronDownIcon = withDefaults(ChevronDown, "ChevronDownIcon");
export const ChevronLeftIcon = withDefaults(ChevronLeft, "ChevronLeftIcon");
export const ChevronRightIcon = withDefaults(ChevronRight, "ChevronRightIcon");
export const CheckIcon = withDefaults(Check, "CheckIcon");
export const CheckCircleIcon = withDefaults(CheckCircle2, "CheckCircleIcon");
export const QuoteIcon = withDefaults(Quote, "QuoteIcon");
export const WhatsAppIcon = withDefaults(MessageCircle, "WhatsAppIcon");
export const SunIcon = withDefaults(Sun, "SunIcon");
export const SendIcon = withDefaults(Send, "SendIcon");
export const LoaderIcon = withDefaults(LoaderCircle, "LoaderIcon");
export const PlayIcon = withDefaults(Play, "PlayIcon");
export const NavigationIcon = withDefaults(Navigation, "NavigationIcon");
export const ClockIcon = withDefaults(Clock, "ClockIcon");
export const CreditCardIcon = withDefaults(CreditCard, "CreditCardIcon");
export const WalletIcon = withDefaults(Wallet, "WalletIcon");
export const SmartphoneIcon = withDefaults(Smartphone, "SmartphoneIcon");
export const ShieldCheckIcon = withDefaults(ShieldCheck, "ShieldCheckIcon");
export const SparklesIcon = withDefaults(Sparkles, "SparklesIcon");
export const MinusIcon = withDefaults(Minus, "MinusIcon");
export const PlusIcon = withDefaults(Plus, "PlusIcon");
export const PencilIcon = withDefaults(Pencil, "PencilIcon");
export const RotateCcwIcon = withDefaults(RotateCcw, "RotateCcwIcon");
export const SaveIcon = withDefaults(Save, "SaveIcon");
export const TrashIcon = withDefaults(Trash2, "TrashIcon");
export const CopyIcon = withDefaults(Copy, "CopyIcon");
export const MountainIcon = withDefaults(Mountain, "MountainIcon");
export const TreesIcon = withDefaults(Trees, "TreesIcon");
export const TentIcon = withDefaults(Tent, "TentIcon");
export const UtensilsIcon = withDefaults(UtensilsCrossed, "UtensilsIcon");
export const VolumeIcon = withDefaults(Volume2, "VolumeIcon");
export const VolumeOffIcon = withDefaults(VolumeX, "VolumeOffIcon");
