import { NextResponse } from "next/server";
import { defaultPackages, type Package } from "@/lib/content";
import { packagesUpdateSchema } from "@/lib/validation";
import { readJsonFile, writeJsonFile } from "@/lib/store";

const PACKAGES_FILE = "packages.json";

function normalisePackages(stored: Package[]): Package[] {
  return stored
    .map((pkg) => {
      const fallback = defaultPackages.find((item) => item.id === pkg.id);
      return {
        ...pkg,
        image: pkg.image || fallback?.image || defaultPackages[0].image,
        perPerson:
          typeof pkg.perPerson === "boolean"
            ? pkg.perPerson
            : (fallback?.perPerson ?? false),
        active: typeof pkg.active === "boolean" ? pkg.active : true,
      };
    })
    .filter((pkg) => pkg.id && pkg.name);
}

export async function GET() {
  try {
    const stored = await readJsonFile<Package[] | null>(PACKAGES_FILE, null);
    const packages = stored ? normalisePackages(stored) : defaultPackages;
    return NextResponse.json({ packages });
  } catch (error) {
    console.error("Failed to read packages", error);
    return NextResponse.json(
      { error: "Could not load packages right now." },
      { status: 500 },
    );
  }
}

export async function PUT(request: Request) {
  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  const parsed = packagesUpdateSchema.safeParse(payload);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: parsed.error.issues[0]?.message ?? "Please review the packages.",
        issues: parsed.error.flatten().fieldErrors,
      },
      { status: 400 },
    );
  }

  const packages: Package[] = parsed.data.packages.map((pkg) => {
    const fallback = defaultPackages.find((item) => item.id === pkg.id);
    return {
      ...pkg,
      image: pkg.image || fallback?.image || defaultPackages[0].image,
      badge: pkg.badge?.trim() || undefined,
      inclusions: pkg.inclusions.map((item) => item.trim()).filter(Boolean),
    };
  });

  try {
    await writeJsonFile(PACKAGES_FILE, packages);
  } catch (error) {
    console.error("Failed to save packages", error);
    return NextResponse.json(
      { error: "We could not save the packages. Please try again." },
      { status: 500 },
    );
  }

  return NextResponse.json({ ok: true, packages });
}
