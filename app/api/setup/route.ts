import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { extractText, getDocumentProxy } from "unpdf";
import { prisma } from "@/lib/prisma";
const getPdfText = async (file: File): Promise<string> => {
  const buffer = await file.arrayBuffer();
  const pdf = await getDocumentProxy(new Uint8Array(buffer));
  const { text } = await extractText(pdf, { mergePages: true });
  return text;
};

export async function POST(request: NextRequest) {
  const session = await auth.api.getSession({ headers: request.headers });

  if (!session)
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const formData = await request.formData();
  console.log(formData);
  const file = formData.get("resume") as File;
  const resumeText = await getPdfText(file);
    const userId = session.user.id;
    const roles = formData.get("roles") as string;
    const threshold = parseInt(formData.get("matchPercentage") as string, 10);
    const locations = formData.get("locations") as string;

    const data = await prisma.userInfo.create({
        data:{
            userId,
            roles,
            locations,
            threshold,
            resumeText,
            isSetupDone:true,
            isFirstScan:true,
        }
    })

  console.log(data);
  return NextResponse.json(
    { message: "Setup data received successfully", data },
    { status: 200 },
  );
}
