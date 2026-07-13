import {NextResponse} from "next/server";
import {session} from "@/lib/auth";

export async function GET(){
  const current=await session();
  return current?NextResponse.json({user:current}):NextResponse.json({error:"غير مصرح"},{status:401});
}
