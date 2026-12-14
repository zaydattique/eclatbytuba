import { NextRequest, NextResponse } from "next/server";
import { getOrderById, updateOrderStatus, CheckoutError } from "@eclat/db";
import {requireAdminSession} from "@/lib/access";

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await requireAdminSession(req);
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  try {
    const order = await getOrderById((await params).id);
    if (!order) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }
    return NextResponse.json({ order }, {headers:{"Cache-Control":"no-store"}});
  } catch (e: unknown) {
    const message = "Failed to load order";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await requireAdminSession(req);
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  try {
    const body = await req.json();
    if (!body.status) {
      return NextResponse.json({ error: "status is required" }, { status: 400 });
    }
    const order = await updateOrderStatus((await params).id, body.status, {
      notes: body.notes,
      trackingNumber: body.trackingNumber,
      markCollected: body.markCollected===true,
      settlementReference:body.settlementReference,
      actorId:user.id,
    });
    if (!order) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }
    return NextResponse.json({ order }, {headers:{"Cache-Control":"no-store"}});
  } catch (e: unknown) {
    if(e instanceof CheckoutError)return NextResponse.json({error:e.message},{status:e.status});
    return NextResponse.json({error:"Failed to update order"},{status:500});
  }
}
