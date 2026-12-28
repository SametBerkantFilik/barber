"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

export default function StatusRefresh(){
  const router=useRouter();
  const [refreshing,setRefreshing]=useState(false);
  useEffect(()=>{const timer=window.setInterval(()=>router.refresh(),30000);return()=>window.clearInterval(timer);},[router]);
  return <button type="button" onClick={()=>{setRefreshing(true);router.refresh();window.setTimeout(()=>setRefreshing(false),700);}} className="min-h-11 border border-line-2 px-4 text-xs font-bold uppercase tracking-[0.14em] text-bone transition-colors hover:border-brass hover:text-brass disabled:opacity-60" disabled={refreshing}>{refreshing?"Yenileniyor…":"Durumu yenile"}</button>;
}
