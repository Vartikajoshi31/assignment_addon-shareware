import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  createSessionToken,
  hashPassword,
  setSessionCookie,
} from "@/lib/auth";
import { orgSignupSchema } from "@/lib/validation";
import { saveValidatedImage } from "@/lib/upload";

export async function POST(request: Request) {
  try {
    const contentType = request.headers.get("content-type") || "";
    let payload: Record<string, unknown> = {};
    let uploadedLogoFile: File | null = null;

    if (contentType.includes("multipart/form-data")) {
      const formData = await request.formData();
      payload = {
        name: formData.get("name"),
        email: formData.get("email"),
        phone: formData.get("phone"),
        password: formData.get("password"),
        logoUrl: formData.get("logoUrl") || "",
        description: formData.get("description") || "",
      };
      const file = formData.get("logoFile");
      if (file instanceof File && file.size > 0) {
        uploadedLogoFile = file;
      }
    } else {
      payload = await request.json();
    }

    const parsed = orgSignupSchema.safeParse(payload);

    if (!parsed.success) {
      return NextResponse.json(
        {
          error: parsed.error.issues[0]?.message || "Validation failed",
          fieldErrors: parsed.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    const { name, email, phone, password, description } = parsed.data;
    let logoUrl = parsed.data.logoUrl || null;

    const existing = await prisma.organization.findUnique({
      where: { email },
      select: { id: true },
    });

    if (existing) {
      return NextResponse.json(
        { error: "An organization with this email already exists." },
        { status: 409 }
      );
    }

    if (uploadedLogoFile) {
      const saved = await saveValidatedImage(uploadedLogoFile);
      if (!saved.ok) {
        return NextResponse.json(
          { error: saved.error, fieldErrors: { logoUrl: [saved.error] } },
          { status: saved.status }
        );
      }
      logoUrl = saved.url;
    }

    const passwordHash = await hashPassword(password);

    const org = await prisma.organization.create({
      data: {
        name,
        email,
        phone,
        passwordHash,
        logoUrl,
        description: description || null,
      },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        logoUrl: true,
        description: true,
      },
    });

    const token = await createSessionToken({
      orgId: org.id,
      email: org.email,
      name: org.name,
    });

    await setSessionCookie(token);

    return NextResponse.json({ organization: org }, { status: 201 });
  } catch (error) {
    console.error("Signup error:", error);
    return NextResponse.json(
      { error: "Failed to create organization account." },
      { status: 500 }
    );
  }
}
