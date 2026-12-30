import Image from "next/image";
import Link from "next/link";
import { journalPosts } from "@/lib/content";
import { getWebsiteConfig } from "@/lib/site-config/get-website-config";

export default async function JournalPage() {
  const website = await getWebsiteConfig();

  return (
    <main className="min-h-screen bg-background px-5 pb-20 pt-10 text-on-surface md:px-12">
      <Link href="/#journal" className="type-label-md uppercase text-primary">← Back to {website.shortName}</Link>
      <header className="mx-auto mt-12 max-w-3xl text-center">
        <p className="type-label-md uppercase text-secondary">Journal</p>
        <h1 className="type-display-lg mt-3">Notes from the hillside.</h1>
        <p className="type-body-md mt-4 text-on-surface-variant">Stories of the land, the kitchen, and the people who make this place feel like home.</p>
      </header>
      <div className="mx-auto mt-12 grid max-w-6xl gap-7 md:grid-cols-2 lg:grid-cols-3">
        {journalPosts.map((post) => (
          <article key={post.title} className="overflow-hidden border border-outline-variant/50 bg-surface-lowest">
            <Image src={post.image} alt={post.title} width={900} height={600} className="aspect-[3/2] w-full object-cover" />
            <div className="p-6">
              <p className="type-label-sm uppercase text-secondary">{post.category} · {post.date}</p>
              <h2 className="type-headline-sm mt-3">{post.title}</h2>
              <p className="type-body-sm mt-3 text-on-surface-variant">{post.excerpt}</p>
              <div className="mt-5 space-y-3">{post.body.map((paragraph) => <p key={paragraph} className="type-body-sm text-on-surface-variant">{paragraph}</p>)}</div>
            </div>
          </article>
        ))}
      </div>
    </main>
  );
}
