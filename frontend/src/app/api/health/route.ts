import { NextResponse } from "next/server";

export function GET() {
  return NextResponse.json({
    service: "formsaathi-web",
    status: "running",
  });
}

