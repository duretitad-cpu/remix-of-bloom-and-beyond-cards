import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import type { User } from '@supabase/supabase-js';
import { supabase } from '@/integrations/supabase/client';
const AuthContext = createContext<{user:User|null;loading:boolean}>({user:null,loading:true});
export function AuthProvider({children}:{children:ReactNode}) {
 const [user,setUser]=useState<User|null>(null); const [loading,setLoading]=useState(true);
 useEffect(()=>{ let alive=true; const {data}=supabase.auth.onAuthStateChange((_event,session)=>{if(alive){setUser(session?.user??null);setLoading(false);}}); void supabase.auth.getUser().then(({data})=>{if(alive){setUser(data.user);setLoading(false);}}); return ()=>{alive=false;data.subscription.unsubscribe();};},[]);
 return <AuthContext.Provider value={{user,loading}}>{children}</AuthContext.Provider>;
}
export function useAccount(){return useContext(AuthContext);}
