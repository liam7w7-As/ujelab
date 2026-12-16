"use client";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import type { Session } from "@supabase/supabase-js";
import { backendConfigured, getClient, providerSettings } from "./client";
import { currentProfile, publicDistricts } from "../admin/api";
import { Access, District, Profile, readableError } from "../admin/model";

type AuthState = {
  loading: boolean;
  session: Session | null;
  profile: Profile | null;
  access: Access | null;
  districts: District[];
  schemaReady: boolean;
  google: boolean;
  error: string;
  reload: () => Promise<void>;
  signOut: () => Promise<void>;
};
const Context = createContext<AuthState | null>(null);
export default function SessionProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [session, setSession] = useState<Session | null>(null),
    [profile, setProfile] = useState<Profile | null>(null),
    [access, setAccess] = useState<Access | null>(null);
  const [districts, setDistricts] = useState<District[]>([]),
    [schemaReady, setSchemaReady] = useState(false),
    [google, setGoogle] = useState(false),
    [loading, setLoading] = useState(true),
    [error, setError] = useState("");
  const request = useRef(0);
  const reload = useCallback(async () => {
    const ticket = ++request.current,
      c = getClient();
    if (!c) {
      setLoading(false);
      return;
    }
    try {
      const result = await c.auth.getSession();
      if (result.error) throw result.error;
      const next = result.data.session;
      const records = next ? await currentProfile(next.user.id) : null;
      if (request.current !== ticket) return;
      setSession(next);
      setProfile(records?.profile ?? null);
      setAccess(records?.access ?? null);
      setError("");
    } catch (error) {
      if (request.current !== ticket) return;
      const local = await c.auth.getSession();
      if (request.current !== ticket) return;
      setSession(local.data.session);
      setProfile(null);
      setAccess(null);
      setError(readableError(error));
    } finally {
      if (request.current === ticket) setLoading(false);
    }
  }, []);
  useEffect(() => {
    let live = true,
      timer: ReturnType<typeof setTimeout>;
    const c = getClient();
    if (!backendConfigured || !c) {
      setLoading(false);
      return;
    }
    const {
      data: { subscription },
    } = c.auth.onAuthStateChange((_event, next) => {
      if (!live) return;
      if (!next) {
        request.current++;
        setSession(null);
        setProfile(null);
        setAccess(null);
        setLoading(false);
      }
      clearTimeout(timer);
      // La consulta se difiere fuera del bloqueo interno de Auth.
      timer = setTimeout(() => {
        if (live) void reload();
      }, 0);
    });
    void reload();
    void providerSettings()
      .then((v) => {
        if (live) setGoogle(v.google);
      })
      .catch(() => {});
    void publicDistricts()
      .then((v) => {
        if (live) {
          setDistricts(v);
          setSchemaReady(true);
        }
      })
      .catch(() => {
        if (live) setSchemaReady(false);
      });
    const focus = () => void reload();
    window.addEventListener("focus", focus);
    return () => {
      live = false;
      request.current++;
      clearTimeout(timer);
      subscription.unsubscribe();
      window.removeEventListener("focus", focus);
    };
  }, [reload]);
  async function signOut() {
    const c = getClient();
    if (!c) return;
    const { error } = await c.auth.signOut();
    if (error) throw error;
    request.current++;
    setSession(null);
    setAccess(null);
    setProfile(null);
  }
  return (
    <Context.Provider
      value={{
        loading,
        session,
        profile,
        access,
        districts,
        schemaReady,
        google,
        error,
        reload,
        signOut,
      }}
    >
      {children}
    </Context.Provider>
  );
}
export function useSession() {
  const state = useContext(Context);
  if (!state) throw new Error("Falta el contexto de sesión de UJELAB.");
  return state;
}
