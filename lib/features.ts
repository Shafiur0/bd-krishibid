import {
  Bot,
  Stethoscope,
  TrendingUp,
  CloudSun,
  Users,
  History,
  Sprout,
  Cpu,
} from "lucide-react";

export const FEATURES = [
  {
    href: "/farmer/chat",
    title: "এগ্রিজিপিটি",
    subtitle: "কৃষি সহায়ক (ভয়েস)",
    icon: Bot,
    color: "bg-emerald-100 text-emerald-700",
  },
  {
    href: "/farmer/doctor",
    title: "ফসল ডাক্তার",
    subtitle: "ছবি তুলে রোগ নির্ণয়",
    icon: Stethoscope,
    color: "bg-rose-100 text-rose-700",
  },
  {
    href: "/farmer/seeds",
    title: "বীজ বাজার",
    subtitle: "উন্নত মানের বীজ অর্ডার",
    icon: Sprout,
    color: "bg-emerald-100 text-emerald-700",
  },
  {
    href: "/farmer/prices",
    title: "বাজার দর",
    subtitle: "দাম ও বিক্রির সময়",
    icon: TrendingUp,
    color: "bg-lime-100 text-lime-700",
  },
  {
    href: "/farmer/irrigation",
    title: "সেচ পরামর্শ",
    subtitle: "আবহাওয়া অনুযায়ী",
    icon: CloudSun,
    color: "bg-amber-100 text-amber-700",
  },
  {
    href: "/farmer/iot",
    title: "আইওটি খামার",
    subtitle: "রিয়েল-টাইম মনিটরিং",
    icon: Cpu,
    color: "bg-sky-100 text-sky-700",
  },
  {
    href: "/farmer/consult",
    title: "বিশেষজ্ঞ পরামর্শ",
    subtitle: "কৃষি অফিসার বুকিং",
    icon: Users,
    color: "bg-orange-100 text-orange-700",
  },
  {
    href: "/farmer/history",
    title: "সেবার ইতিহাস",
    subtitle: "পূর্ববর্তী রোগ ও বুকিং",
    icon: History,
    color: "bg-sky-100 text-sky-700",
  },
];
