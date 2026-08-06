import { createClient } from "@supabase/supabase-js";

// Types mapping Database Schema
export interface User {
  id: string;
  phone: string;
  name: string;
  role: "farmer" | "officer" | "admin";
  district: string;
  crop_types: string[];
  avatar_url: string;
  created_at: string;
}

export interface ChatSession {
  id: string;
  user_id: string;
  messages: Array<{ role: "user" | "assistant"; content: string; timestamp: string }>;
  crop_context?: string;
  created_at: string;
}

export interface Diagnosis {
  id: string;
  farmer_id: string;
  image_url: string;
  disease_name: string;
  severity: "healthy" | "mild" | "moderate" | "severe";
  treatment_text: string;
  medicine_name: string;
  medicine_url: string;
  confidence_score: number;
  created_at: string;
  crop_name?: string;
}

export interface OfficerProfile {
  id: string;
  user_id: string;
  name: string; // denormalized for easier rendering
  bio: string;
  specialties: string[];
  district: string;
  fee_per_session: number;
  rating: number;
  total_sessions: number;
  verified: boolean;
  available_slots: string[]; // string representation of hours (e.g. ["10:00 AM", "02:00 PM"])
}

export interface Consultation {
  id: string;
  farmer_id: string;
  farmer_name?: string;
  officer_id: string;
  officer_name?: string;
  slot_time: string;
  status: "pending" | "paid" | "completed" | "cancelled";
  fee: number;
  payment_ref?: string;
  prescription_url?: string;
  notes?: string;
  created_at: string;
  crop_image?: string;
  disease_name?: string;
  symptoms?: string;
  severity?: string;
  treatment?: string;
  ai_medicine_name?: string;
  ai_medicine_dosage?: string;
  fertilizer_needed?: string;
  confidence_score?: number;
}

export interface MarketPrice {
  id: string;
  crop_name: string;
  market_name: string;
  district: string;
  price_per_kg: number;
  date: string;
  source: string;
}

export interface Prescription {
  id: string;
  consultation_id: string;
  medicine_name: string;
  dosage: string;
  product_url: string;
  notes: string;
  created_at: string;
}

export interface SeedProduct {
  id: string;
  name: string;
  name_en: string;
  crop_type: string;
  crop_type_en: string;
  price: number;
  germination_rate: string;
  purity: string;
  description: string;
  description_en: string;
  image_url: string;
  availability: "in_stock" | "out_of_stock";
}

export interface SeedOrder {
  id: string;
  farmer_id: string;
  farmer_name: string;
  farmer_phone: string;
  items: Array<{
    seed_id: string;
    name: string;
    name_en: string;
    quantity: number;
    price: number;
  }>;
  total_amount: number;
  shipping_address: string;
  payment_method: "cod" | "bkash";
  bkash_number?: string;
  transaction_id?: string;
  status: "pending" | "processing" | "shipped" | "delivered" | "cancelled";
  created_at: string;
}

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || "";
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "";

export const isMockMode = !supabaseUrl || !supabaseAnonKey;

// Real Supabase client instance (conditional)
export const supabase = !isMockMode ? createClient(supabaseUrl, supabaseAnonKey) : null;

// Initial data for seeding the offline mock database
const SEED_USERS: User[] = [
  {
    id: "farmer-123",
    phone: "01711111111",
    name: "আব্দুর রহমান",
    role: "farmer",
    district: "বগুড়া",
    crop_types: ["ধান", "আলু"],
    avatar_url: "https://images.unsplash.com/photo-1542838132-92c53300491e?w=150",
    created_at: new Date().toISOString(),
  },
  {
    id: "officer-456",
    phone: "01722222222",
    name: "কৃষিবিদ রফিকুল ইসলাম",
    role: "officer",
    district: "ঢাকা",
    crop_types: ["ধান", "গম"],
    avatar_url: "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=150",
    created_at: new Date().toISOString(),
  },
  {
    id: "officer-789",
    phone: "01722222223",
    name: "কৃষিবিদ সালমা আক্তার",
    role: "officer",
    district: "বগুড়া",
    crop_types: ["সবজি", "আলু"],
    avatar_url: "https://images.unsplash.com/photo-1580894732444-8fecef2271ff?w=150",
    created_at: new Date().toISOString(),
  },
  {
    id: "admin-999",
    phone: "01733333333",
    name: "সোহেল রানা",
    role: "admin",
    district: "ঢাকা",
    crop_types: [],
    avatar_url: "",
    created_at: new Date().toISOString(),
  },
];

const SEED_OFFICER_PROFILES: OfficerProfile[] = [
  {
    id: "profile-456",
    user_id: "officer-456",
    name: "কৃষিবিদ রফিকুল ইসলাম",
    bio: "১৫ বছরের অভিজ্ঞ ধান ও গম চাষ বিষয়ক গবেষক। শেরেবাংলা কৃষি বিশ্ববিদ্যালয়।",
    specialties: ["ধান", "গম"],
    district: "ঢাকা",
    fee_per_session: 100,
    rating: 4.8,
    total_sessions: 24,
    verified: true,
    available_slots: ["০৯:০০ AM", "১১:০০ AM", "০৩:০০ PM", "০৫:০০ PM"],
  },
  {
    id: "profile-789",
    user_id: "officer-789",
    name: "কৃষিবিদ সালমা আক্তার",
    bio: "সবজি চাষ ও জৈব সার প্রয়োগ বিশেষজ্ঞ। বাংলাদেশ কৃষি গবেষণা ইনস্টিটিউট।",
    specialties: ["সবজি", "আলু", "টমেটো"],
    district: "বগুড়া",
    fee_per_session: 150,
    rating: 4.9,
    total_sessions: 42,
    verified: true,
    available_slots: ["১০:০০ AM", "১২:০০ PM", "০২:০০ PM", "০৪:০০ PM"],
  },
];

const SEED_MARKET_PRICES: MarketPrice[] = [
  { id: "p1", crop_name: "ধান", market_name: "ঢাকা (কারওয়ান বাজার)", district: "ঢাকা", price_per_kg: 32.50, date: new Date().toISOString(), source: "কৃষি বিপণন অধিদপ্তর" },
  { id: "p2", crop_name: "ধান", market_name: "বগুড়া হাট", district: "বগুড়া", price_per_kg: 29.50, date: new Date().toISOString(), source: "স্থানীয় বাজার" },
  { id: "p3", crop_name: "আলু", market_name: "মুন্সিগঞ্জ বাজার", district: "মুন্সিগঞ্জ", price_per_kg: 28.00, date: new Date().toISOString(), source: "কৃষি বিপণন অধিদপ্তর" },
  { id: "p4", crop_name: "আলু", market_name: "ঢাকা বাজার", district: "ঢাকা", price_per_kg: 35.00, date: new Date().toISOString(), source: "স্থানীয় বাজার" },
  { id: "p5", crop_name: "পেঁয়াজ", market_name: "পাবনা বাজার", district: "পাবনা", price_per_kg: 55.00, date: new Date().toISOString(), source: "কৃষি বিপণন অধিদপ্তর" },
  { id: "p6", crop_name: "টমেটো", market_name: "ঢাকা বাজার", district: "ঢাকা", price_per_kg: 45.00, date: new Date().toISOString(), source: "স্থানীয় বাজার" },
];

const SEED_PRODUCTS: SeedProduct[] = [
  {
    id: "seed-1",
    name: "ব্রি ধান ২৮ (উнят বীজ)",
    name_en: "BRRI Dhan 28 (Premium)",
    crop_type: "ধান",
    crop_type_en: "Rice",
    price: 120,
    germination_rate: "৯৮%",
    purity: "৯৯%",
    description: "লবণাক্ততা সহনশীল ও অধিক ফলনশীল বোরো ধান বীজ। কম সময়ে বেশি ফলন দেয়।",
    description_en: "Salinity tolerant and high-yielding Boro rice seeds. Produces maximum yield in short duration.",
    image_url: "https://images.unsplash.com/photo-1574323347407-f5e1ad6d020b?w=400",
    availability: "in_stock"
  },
  {
    id: "seed-2",
    name: "বারি আলু ৭ (ডায়মন্ড)",
    name_en: "BARI Alu 7 (Diamant)",
    crop_type: "আলু",
    crop_type_en: "Potato",
    price: 80,
    germination_rate: "৯৫%",
    purity: "৯৮%",
    description: "লেট ব্লাইট বা ঝলসানো রোগ প্রতিরোধী এবং বাজারে উচ্চ চাহিদা সম্পন্ন আলু বীজ।",
    description_en: "Late blight resistant and high market demand potato seed tubers.",
    image_url: "https://images.unsplash.com/photo-1518977676601-b53f82aba655?w=400",
    availability: "in_stock"
  },
  {
    id: "seed-3",
    name: "লাল তীর লাল শাক বীজ",
    name_en: "Lal Teer Red Amaranth Seeds",
    crop_type: "সবজি",
    crop_type_en: "Vegetables",
    price: 350,
    germination_rate: "৯০%",
    purity: "৯৭%",
    description: "দ্রুত বর্ধনশীল ও সুস্বাদু লাল শাক বীজ। বছরের যেকোনো সময় চাষযোগ্য এবং অত্যন্ত পুষ্টিকর।",
    description_en: "Fast-growing and tasty red amaranth seeds. Suitable for year-round cultivation and highly nutritious.",
    image_url: "/red_amaranth_seeds.png",
    availability: "in_stock"
  },
  {
    id: "seed-4",
    name: "বারি টমেটো ১৪ (উন্নত জাত)",
    name_en: "BARI Tomato 14 (High Quality)",
    crop_type: "সবজি",
    crop_type_en: "Vegetables",
    price: 450,
    germination_rate: "৯২%",
    purity: "৯৮%",
    description: "উচ্চ ফলনশীল, সুস্বাদু ও দীর্ঘস্থায়ী টমেটো বীজ। রোগ বালাই সহনশীল জাত।",
    description_en: "High-yielding, tasty and long shelf-life tomato seeds. Pest and disease resistant variety.",
    image_url: "https://images.unsplash.com/photo-1592924357228-91a4daadcfea?w=400",
    availability: "in_stock"
  },
  {
    id: "seed-5",
    name: "বারি গম ২৮ (উন্নত)",
    name_en: "BARI Wheat 28 (Premium)",
    crop_type: "গম",
    crop_type_en: "Wheat",
    price: 150,
    germination_rate: "৯৬%",
    purity: "৯৯%",
    description: "তাপ সহনশীল ও মরিচা রোগ প্রতিরোধী উন্নত জাতের গম বীজ। মাঠ পর্যায়ে নির্ভরযোগ্য ফসল।",
    description_en: "Heat-tolerant and rust-resistant high-quality wheat seeds. A reliable crop at the field level.",
    image_url: "https://images.unsplash.com/photo-1574323347407-f5e1ad6d020b?w=400",
    availability: "in_stock"
  }
];

// Initialize localStorage databases if not present
function initializeMockDB() {
  if (typeof window === "undefined") return;

  const initData = (key: string, initial: any) => {
    if (!localStorage.getItem(key)) {
      localStorage.setItem(key, JSON.stringify(initial));
    }
  };

  initData("agri_users", SEED_USERS);
  initData("agri_officer_profiles", SEED_OFFICER_PROFILES);
  initData("agri_market_prices", SEED_MARKET_PRICES);
  initData("agri_diagnoses", []);
  initData("agri_chat_sessions", []);
  initData("agri_consultations", []);
  initData("agri_prescriptions", []);
  initData("agri_seeds", SEED_PRODUCTS);
  initData("agri_seed_orders", []);
}

// Local mock database controller
export const mockDb = {
  initialize: initializeMockDB,

  getItems: <T>(key: string): T[] => {
    initializeMockDB();
    if (typeof window === "undefined") return [];
    return JSON.parse(localStorage.getItem(key) || "[]");
  },

  setItems: <T>(key: string, items: T[]): void => {
    if (typeof window === "undefined") return;
    localStorage.setItem(key, JSON.stringify(items));
  },

  // Users
  getUserByPhone: async (phone: string): Promise<User | null> => {
    if (!isMockMode && supabase) {
      const { data, error } = await supabase
        .from("agri_users")
        .select("*")
        .eq("phone", phone)
        .maybeSingle();
      if (error) console.error("Error fetching user by phone:", error);
      return data;
    }
    const users = mockDb.getItems<User>("agri_users");
    return users.find((u) => u.phone === phone) || null;
  },

  getUserById: async (id: string): Promise<User | null> => {
    if (!isMockMode && supabase) {
      const { data, error } = await supabase
        .from("agri_users")
        .select("*")
        .eq("id", id)
        .maybeSingle();
      if (error) console.error("Error fetching user by id:", error);
      return data;
    }
    const users = mockDb.getItems<User>("agri_users");
    return users.find((u) => u.id === id) || null;
  },

  createUser: async (user: Omit<User, "id" | "created_at">): Promise<User> => {
    if (!isMockMode && supabase) {
      const newUser: User = {
        ...user,
        id: "u-" + Math.random().toString(36).substr(2, 9),
        created_at: new Date().toISOString(),
      };
      const { data, error } = await supabase
        .from("agri_users")
        .insert(newUser)
        .select()
        .single();
      if (error) {
        console.error("Error creating user:", error);
        throw error;
      }

      // If role is officer, auto-create a profile too
      if (user.role === "officer") {
        const newProfile: OfficerProfile = {
          id: "p-" + Math.random().toString(36).substr(2, 9),
          user_id: newUser.id,
          name: newUser.name,
          bio: "নতুন কৃষি কর্মকর্তা। তথ্য এখনও পূরণ করা হয়নি।",
          specialties: user.crop_types || [],
          district: user.district || "ঢাকা",
          fee_per_session: 100,
          rating: 5.0,
          total_sessions: 0,
          verified: false,
          available_slots: ["০৯:০০ AM", "০২:০০ PM"],
        };
        const { error: profileErr } = await supabase
          .from("agri_officer_profiles")
          .insert(newProfile);
        if (profileErr) console.error("Error creating officer profile:", profileErr);
      }

      return data;
    }

    const users = mockDb.getItems<User>("agri_users");
    const newUser: User = {
      ...user,
      id: "u-" + Math.random().toString(36).substr(2, 9),
      created_at: new Date().toISOString(),
    };
    users.push(newUser);
    mockDb.setItems("agri_users", users);

    // If role is officer, auto-create a profile too
    if (user.role === "officer") {
      const profiles = mockDb.getItems<OfficerProfile>("agri_officer_profiles");
      profiles.push({
        id: "p-" + Math.random().toString(36).substr(2, 9),
        user_id: newUser.id,
        name: newUser.name,
        bio: "নতুন কৃষি কর্মকর্তা। তথ্য এখনও পূরণ করা হয়নি।",
        specialties: user.crop_types || [],
        district: user.district || "ঢাকা",
        fee_per_session: 100,
        rating: 5.0,
        total_sessions: 0,
        verified: false,
        available_slots: ["০৯:০০ AM", "০২:০০ PM"],
      });
      mockDb.setItems("agri_officer_profiles", profiles);
    }

    return newUser;
  },

  updateUser: async (id: string, updates: Partial<User>): Promise<User | null> => {
    if (!isMockMode && supabase) {
      const { data, error } = await supabase
        .from("agri_users")
        .update(updates)
        .eq("id", id)
        .select()
        .maybeSingle();
      if (error) console.error("Error updating user:", error);
      return data;
    }
    const users = mockDb.getItems<User>("agri_users");
    const idx = users.findIndex((u) => u.id === id);
    if (idx === -1) return null;
    users[idx] = { ...users[idx], ...updates };
    mockDb.setItems("agri_users", users);
    return users[idx];
  },

  getUsers: async (): Promise<User[]> => {
    if (!isMockMode && supabase) {
      const { data, error } = await supabase
        .from("agri_users")
        .select("*");
      if (error) console.error("Error getting users:", error);
      return data || [];
    }
    return mockDb.getItems<User>("agri_users");
  },

  // Officer Profiles
  getOfficerProfiles: async (verifiedOnly = false): Promise<OfficerProfile[]> => {
    if (!isMockMode && supabase) {
      let query = supabase.from("agri_officer_profiles").select("*");
      if (verifiedOnly) {
        query = query.eq("verified", true);
      }
      const { data, error } = await query;
      if (error) console.error("Error getting officer profiles:", error);
      return data || [];
    }
    const profiles = mockDb.getItems<OfficerProfile>("agri_officer_profiles");
    return verifiedOnly ? profiles.filter((p) => p.verified) : profiles;
  },

  getOfficerProfileByUserId: async (userId: string): Promise<OfficerProfile | null> => {
    if (!isMockMode && supabase) {
      const { data, error } = await supabase
        .from("agri_officer_profiles")
        .select("*")
        .eq("user_id", userId)
        .maybeSingle();
      if (error) console.error("Error getting officer profile by user_id:", error);
      return data;
    }
    const profiles = mockDb.getItems<OfficerProfile>("agri_officer_profiles");
    return profiles.find((p) => p.user_id === userId) || null;
  },

  updateOfficerProfile: async (id: string, updates: Partial<OfficerProfile>): Promise<OfficerProfile | null> => {
    if (!isMockMode && supabase) {
      const { data: existing } = await supabase
        .from("agri_officer_profiles")
        .select("id")
        .or(`id.eq.${id},user_id.eq.${id}`)
        .maybeSingle();
      
      const targetId = existing?.id || id;
      const { data, error } = await supabase
        .from("agri_officer_profiles")
        .update(updates)
        .eq("id", targetId)
        .select()
        .maybeSingle();
      if (error) console.error("Error updating officer profile:", error);
      return data;
    }
    const profiles = mockDb.getItems<OfficerProfile>("agri_officer_profiles");
    const idx = profiles.findIndex((p) => p.id === id || p.user_id === id);
    if (idx === -1) return null;
    profiles[idx] = { ...profiles[idx], ...updates };
    mockDb.setItems("agri_officer_profiles", profiles);
    return profiles[idx];
  },

  // Diagnoses
  createDiagnosis: async (diag: Omit<Diagnosis, "id" | "created_at">): Promise<Diagnosis> => {
    if (!isMockMode && supabase) {
      const newDiag = {
        ...diag,
        id: "diag-" + Math.random().toString(36).substr(2, 9),
        created_at: new Date().toISOString(),
      };
      const { data, error } = await supabase
        .from("agri_diagnoses")
        .insert(newDiag)
        .select()
        .single();
      if (error) {
        console.error("Error creating diagnosis:", error);
        throw error;
      }
      return data;
    }
    const diags = mockDb.getItems<Diagnosis>("agri_diagnoses");
    const newDiag: Diagnosis = {
      ...diag,
      id: "diag-" + Math.random().toString(36).substr(2, 9),
      created_at: new Date().toISOString(),
    };
    diags.push(newDiag);
    mockDb.setItems("agri_diagnoses", diags);
    return newDiag;
  },

  deleteDiagnosis: async (id: string): Promise<boolean> => {
    if (!isMockMode && supabase) {
      const { error } = await supabase
        .from("agri_diagnoses")
        .delete()
        .eq("id", id);
      if (error) {
        console.error("Error deleting diagnosis:", error);
        return false;
      }
      return true;
    }
    const diags = mockDb.getItems<Diagnosis>("agri_diagnoses");
    const filtered = diags.filter((d) => d.id !== id);
    mockDb.setItems("agri_diagnoses", filtered);
    return true;
  },

  getDiagnosesByFarmer: async (farmerId: string): Promise<Diagnosis[]> => {
    if (!isMockMode && supabase) {
      const { data, error } = await supabase
        .from("agri_diagnoses")
        .select("*")
        .eq("farmer_id", farmerId)
        .order("created_at", { ascending: false });
      if (error) console.error("Error getting diagnoses by farmer:", error);
      return data || [];
    }
    const diags = mockDb.getItems<Diagnosis>("agri_diagnoses");
    return diags.filter((d) => d.farmer_id === farmerId).sort((a,b) => b.created_at.localeCompare(a.created_at));
  },

  getDiagnoses: async (): Promise<Diagnosis[]> => {
    if (!isMockMode && supabase) {
      const { data, error } = await supabase
        .from("agri_diagnoses")
        .select("*")
        .order("created_at", { ascending: false });
      if (error) console.error("Error getting diagnoses:", error);
      return data || [];
    }
    return mockDb.getItems<Diagnosis>("agri_diagnoses").sort((a,b) => b.created_at.localeCompare(a.created_at));
  },

  // Consultations
  createConsultation: async (consult: Omit<Consultation, "id" | "created_at" | "status">): Promise<Consultation> => {
    if (!isMockMode && supabase) {
      const farmer = await mockDb.getUserById(consult.farmer_id);
      const officer = await mockDb.getUserById(consult.officer_id);
      const newConsult = {
        ...consult,
        id: "c-" + Math.random().toString(36).substr(2, 9),
        farmer_name: farmer?.name || "কৃষক",
        officer_name: officer?.name || "কৃষিবিদ",
        status: "pending" as const,
        created_at: new Date().toISOString(),
      };
      const { data, error } = await supabase
        .from("agri_consultations")
        .insert(newConsult)
        .select()
        .single();
      if (error) {
        console.error("Error creating consultation:", error);
        throw error;
      }
      return data;
    }
    const consults = mockDb.getItems<Consultation>("agri_consultations");
    
    const farmer = await mockDb.getUserById(consult.farmer_id);
    const officer = await mockDb.getUserById(consult.officer_id);

    const newConsult: Consultation = {
      ...consult,
      id: "c-" + Math.random().toString(36).substr(2, 9),
      farmer_name: farmer?.name || "কৃষক",
      officer_name: officer?.name || "কৃষিবিদ",
      status: "pending",
      created_at: new Date().toISOString(),
    };
    consults.push(newConsult);
    mockDb.setItems("agri_consultations", consults);
    return newConsult;
  },

  getConsultationsByFarmer: async (farmerId: string): Promise<Consultation[]> => {
    if (!isMockMode && supabase) {
      const { data, error } = await supabase
        .from("agri_consultations")
        .select("*")
        .eq("farmer_id", farmerId)
        .order("created_at", { ascending: false });
      if (error) console.error("Error getting consultations by farmer:", error);
      return data || [];
    }
    const consults = mockDb.getItems<Consultation>("agri_consultations");
    return consults.filter((c) => c.farmer_id === farmerId).sort((a,b) => b.created_at.localeCompare(a.created_at));
  },

  getConsultationsByOfficer: async (officerId: string): Promise<Consultation[]> => {
    if (!isMockMode && supabase) {
      const { data, error } = await supabase
        .from("agri_consultations")
        .select("*")
        .eq("officer_id", officerId)
        .order("created_at", { ascending: false });
      if (error) console.error("Error getting consultations by officer:", error);
      return data || [];
    }
    const consults = mockDb.getItems<Consultation>("agri_consultations");
    return consults.filter((c) => c.officer_id === officerId).sort((a,b) => b.created_at.localeCompare(a.created_at));
  },

  getConsultations: async (): Promise<Consultation[]> => {
    if (!isMockMode && supabase) {
      const { data, error } = await supabase
        .from("agri_consultations")
        .select("*")
        .order("created_at", { ascending: false });
      if (error) console.error("Error getting all consultations:", error);
      return data || [];
    }
    const consults = mockDb.getItems<Consultation>("agri_consultations");
    return consults.sort((a,b) => b.created_at.localeCompare(a.created_at));
  },

  getConsultationById: async (id: string): Promise<Consultation | null> => {
    if (!isMockMode && supabase) {
      const { data, error } = await supabase
        .from("agri_consultations")
        .select("*")
        .eq("id", id)
        .maybeSingle();
      if (error) console.error("Error getting consultation by id:", error);
      return data;
    }
    const consults = mockDb.getItems<Consultation>("agri_consultations");
    return consults.find((c) => c.id === id) || null;
  },

  updateConsultation: async (id: string, updates: Partial<Consultation>): Promise<Consultation | null> => {
    if (!isMockMode && supabase) {
      const { data, error } = await supabase
        .from("agri_consultations")
        .update(updates)
        .eq("id", id)
        .select()
        .maybeSingle();
      if (error) console.error("Error updating consultation:", error);
      return data;
    }
    const consults = mockDb.getItems<Consultation>("agri_consultations");
    const idx = consults.findIndex((c) => c.id === id);
    if (idx === -1) return null;
    consults[idx] = { ...consults[idx], ...updates };
    mockDb.setItems("agri_consultations", consults);
    return consults[idx];
  },

  // Prescriptions
  createPrescription: async (presc: Omit<Prescription, "id" | "created_at">): Promise<Prescription> => {
    if (!isMockMode && supabase) {
      const newPresc = {
        ...presc,
        id: "presc-" + Math.random().toString(36).substr(2, 9),
        created_at: new Date().toISOString(),
      };
      const { data, error } = await supabase
        .from("agri_prescriptions")
        .insert(newPresc)
        .select()
        .single();
      if (error) {
        console.error("Error creating prescription:", error);
        throw error;
      }
      return data;
    }
    const prescs = mockDb.getItems<Prescription>("agri_prescriptions");
    const newPresc: Prescription = {
      ...presc,
      id: "presc-" + Math.random().toString(36).substr(2, 9),
      created_at: new Date().toISOString(),
    };
    prescs.push(newPresc);
    mockDb.setItems("agri_prescriptions", prescs);
    return newPresc;
  },

  getPrescriptionByConsultation: async (consultationId: string): Promise<Prescription | null> => {
    if (!isMockMode && supabase) {
      const { data, error } = await supabase
        .from("agri_prescriptions")
        .select("*")
        .eq("consultation_id", consultationId)
        .maybeSingle();
      if (error) console.error("Error getting prescription by consultation_id:", error);
      return data;
    }
    const prescs = mockDb.getItems<Prescription>("agri_prescriptions");
    return prescs.find((p) => p.consultation_id === consultationId) || null;
  },

  getPrescriptionsByConsultations: async (consultationIds: string[]): Promise<Prescription[]> => {
    if (consultationIds.length === 0) return [];
    if (!isMockMode && supabase) {
      const { data, error } = await supabase
        .from("agri_prescriptions")
        .select("*")
        .in("consultation_id", consultationIds);
      if (error) console.error("Error getting prescriptions by consultation ids:", error);
      return data || [];
    }
    const prescs = mockDb.getItems<Prescription>("agri_prescriptions");
    return prescs.filter((p) => consultationIds.includes(p.consultation_id));
  },

  getPrescriptions: async (): Promise<Prescription[]> => {
    if (!isMockMode && supabase) {
      const { data, error } = await supabase
        .from("agri_prescriptions")
        .select("*")
        .order("created_at", { ascending: false });
      if (error) console.error("Error getting all prescriptions:", error);
      return data || [];
    }
    const prescs = mockDb.getItems<Prescription>("agri_prescriptions");
    return prescs.sort((a,b) => b.created_at.localeCompare(a.created_at));
  },

  // Market Prices
  getMarketPrices: async (): Promise<MarketPrice[]> => {
    if (!isMockMode && supabase) {
      const { data, error } = await supabase
        .from("agri_market_prices")
        .select("*");
      if (error) console.error("Error getting market prices:", error);
      return data || [];
    }
    return mockDb.getItems<MarketPrice>("agri_market_prices");
  },

  updateMarketPrice: async (id: string, price: number): Promise<MarketPrice | null> => {
    if (!isMockMode && supabase) {
      const { data, error } = await supabase
        .from("agri_market_prices")
        .update({ price_per_kg: price, date: new Date().toISOString() })
        .eq("id", id)
        .select()
        .maybeSingle();
      if (error) console.error("Error updating market price:", error);
      return data;
    }
    const prices = mockDb.getItems<MarketPrice>("agri_market_prices");
    const idx = prices.findIndex((p) => p.id === id);
    if (idx === -1) return null;
    prices[idx].price_per_kg = price;
    prices[idx].date = new Date().toISOString();
    mockDb.setItems("agri_market_prices", prices);
    return prices[idx];
  },

  // Chat sessions
  createChatSession: async (userId: string, messages: any[], cropContext?: string): Promise<ChatSession> => {
    if (!isMockMode && supabase) {
      const newChat = {
        id: "chat-" + Math.random().toString(36).substr(2, 9),
        user_id: userId,
        messages,
        crop_context: cropContext,
        created_at: new Date().toISOString(),
      };
      const { data, error } = await supabase
        .from("agri_chat_sessions")
        .insert(newChat)
        .select()
        .single();
      if (error) {
        console.error("Error creating chat session:", error);
        throw error;
      }
      return data;
    }
    const chats = mockDb.getItems<ChatSession>("agri_chat_sessions");
    const newChat: ChatSession = {
      id: "chat-" + Math.random().toString(36).substr(2, 9),
      user_id: userId,
      messages,
      crop_context: cropContext,
      created_at: new Date().toISOString(),
    };
    chats.push(newChat);
    mockDb.setItems("agri_chat_sessions", chats);
    return newChat;
  },

  getChatSessionsByUser: async (userId: string): Promise<ChatSession[]> => {
    if (!isMockMode && supabase) {
      const { data, error } = await supabase
        .from("agri_chat_sessions")
        .select("*")
        .eq("user_id", userId)
        .order("created_at", { ascending: false });
      if (error) console.error("Error getting chat sessions:", error);
      return data || [];
    }
    const chats = mockDb.getItems<ChatSession>("agri_chat_sessions");
    return chats.filter((c) => c.user_id === userId).sort((a,b) => b.created_at.localeCompare(a.created_at));
  },

  deleteChatSession: async (sessionId: string): Promise<boolean> => {
    if (!isMockMode && supabase) {
      const { error } = await supabase
        .from("agri_chat_sessions")
        .delete()
        .eq("id", sessionId);
      if (error) {
        console.error("Error deleting chat session:", error);
        return false;
      }
      return true;
    }
    const chats = mockDb.getItems<ChatSession>("agri_chat_sessions");
    const updatedChats = chats.filter((c) => c.id !== sessionId);
    mockDb.setItems("agri_chat_sessions", updatedChats);
    return true;
  },

  // Seeds & Seed Orders
  getSeeds: async (): Promise<SeedProduct[]> => {
    if (!isMockMode && supabase) {
      const { data, error } = await supabase
        .from("agri_seeds")
        .select("*");
      if (!error) {
        return data || [];
      }
      console.warn("Supabase table 'agri_seeds' not found, falling back to mock database:", error);
    }
    return mockDb.getItems<SeedProduct>("agri_seeds");
  },

  createSeedOrder: async (order: Omit<SeedOrder, "id" | "created_at" | "status">): Promise<SeedOrder> => {
    const newOrder: SeedOrder = {
      ...order,
      id: "order-" + Math.random().toString(36).substr(2, 9),
      status: "pending",
      created_at: new Date().toISOString(),
    };
    if (!isMockMode && supabase) {
      const { data, error } = await supabase
        .from("agri_seed_orders")
        .insert(newOrder)
        .select()
        .single();
      if (!error) {
        return data;
      }
      console.warn("Supabase table 'agri_seed_orders' not found, falling back to mock database:", error);
    }
    const orders = mockDb.getItems<SeedOrder>("agri_seed_orders");
    orders.push(newOrder);
    mockDb.setItems("agri_seed_orders", orders);
    return newOrder;
  },

  getSeedOrdersByFarmer: async (farmerId: string): Promise<SeedOrder[]> => {
    if (!isMockMode && supabase) {
      const { data, error } = await supabase
        .from("agri_seed_orders")
        .select("*")
        .eq("farmer_id", farmerId)
        .order("created_at", { ascending: false });
      if (!error) {
        return data || [];
      }
      console.warn("Supabase table 'agri_seed_orders' not found, falling back to mock database:", error);
    }
    const orders = mockDb.getItems<SeedOrder>("agri_seed_orders");
    return orders.filter((o) => o.farmer_id === farmerId).sort((a, b) => b.created_at.localeCompare(a.created_at));
  },

  getSeedOrders: async (): Promise<SeedOrder[]> => {
    if (!isMockMode && supabase) {
      const { data, error } = await supabase
        .from("agri_seed_orders")
        .select("*")
        .order("created_at", { ascending: false });
      if (!error) {
        return data || [];
      }
      console.warn("Supabase table 'agri_seed_orders' not found, falling back to mock database:", error);
    }
    const orders = mockDb.getItems<SeedOrder>("agri_seed_orders");
    return orders.sort((a, b) => b.created_at.localeCompare(a.created_at));
  },

  updateSeedOrderStatus: async (orderId: string, status: SeedOrder["status"]): Promise<SeedOrder | null> => {
    if (!isMockMode && supabase) {
      const { data, error } = await supabase
        .from("agri_seed_orders")
        .update({ status })
        .eq("id", orderId)
        .select()
        .maybeSingle();
      if (!error) {
        return data;
      }
      console.warn("Supabase table 'agri_seed_orders' not found, falling back to mock database:", error);
    }
    const orders = mockDb.getItems<SeedOrder>("agri_seed_orders");
    const idx = orders.findIndex((o) => o.id === orderId);
    if (idx === -1) return null;
    orders[idx].status = status;
    mockDb.setItems("agri_seed_orders", orders);
    return orders[idx];
  },
};
