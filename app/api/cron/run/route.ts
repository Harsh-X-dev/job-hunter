import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import axiosClient from "@/lib/axiosClient";

export async function GET(req: NextRequest) {
  try {
    const session = await auth.api.getSession({ headers: req.headers });

    if (!session) {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }

    const userInfo = await prisma.userInfo.findUnique({
      where: { userId: session.user.id },
    });

    if (!userInfo) {
      return NextResponse.json(
        { message: "User setup not completed." },
        { status: 404 },
      );
    }

    const roles = JSON.parse(userInfo.roles ?? "[]") as string[];
    const locations = JSON.parse(userInfo.locations ?? "[]") as string[];

    if (roles.length === 0 || locations.length === 0) {
      return NextResponse.json(
        { message: "No roles or locations configured." },
        { status: 400 },
      );
    }

    try {
      const res = await axiosClient.post(process.env.job_scraper_api!, {
        roles,
        locations,
        remote: true,
        results_wanted: 20,
        hours_old: 72,
      });

      console.log(res);

      return NextResponse.json({
        success: true,
        message: "Jobs fetched successfully",
        data: res.data,
      });
    } catch (error) {
      console.error("Error fetching jobs:", error);
      return NextResponse.json(
        { message: "Failed to fetch jobs" },
        { status: 502 },
      );
    }
  } catch (error) {
    console.error(error);
    return NextResponse.json(
      { message: "Internal Server Error" },
      { status: 500 },
    );
  }
}
