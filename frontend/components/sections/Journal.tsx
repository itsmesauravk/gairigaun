"use client";

import { publicApiFetch } from "@/lib/api/backend";
import { useEffect, useState } from "react";
import { format, parseISO } from "date-fns";
import { ArrowRightIcon } from "@/components/ui/icons";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { ImageFrame } from "@/components/ui/ImageFrame";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { Reveal } from "@/components/ui/Reveal";
import { Section } from "@/components/ui/Section";
import { SectionHeading } from "@/components/ui/SectionHeading";
import {
  useWebsiteConfig,
  useWebsiteConfigReady,
} from "@/components/site/WebsiteConfigProvider";
import type { JournalPost } from "@/lib/content";

function displayDate(value: string): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return value;
  const parsed = parseISO(value);
  return Number.isNaN(parsed.getTime()) ? value : format(parsed, "dd MMM yyyy");
}

export function Journal({
  showViewMore = true,
}: {
  showViewMore?: boolean;
}) {
  const website = useWebsiteConfig();
  const configReady = useWebsiteConfigReady();
  const enabled = configReady && website.features.journal;
  const [posts, setPosts] = useState<JournalPost[]>([]);
  const [activePost, setActivePost] = useState<JournalPost | null>(null);

  useEffect(() => {
    if (!enabled) return;
    let cancelled = false;
    publicApiFetch("/api/journal", { cache: "no-store" })
      .then((response) => (response.ok ? response.json() : null))
      .then((data: { posts?: JournalPost[] } | null) => {
        if (!cancelled && Array.isArray(data?.posts)) {
          setPosts(
            data.posts.map((post) => ({
              ...post,
              body: Array.isArray(post.body) ? post.body : [],
            })),
          );
        }
      })
      .catch(() => {
        // Leave journal posts empty when the API is unavailable.
      });

    return () => {
      cancelled = true;
    };
  }, [enabled]);

  if (!enabled) return null;

  return (
    <Section tone="tint" id="journal">
      <Reveal>
        <SectionHeading
          eyebrow="Journal"
          title="Notes from the hillside."
          description="Stories of the land, the kitchen, and the people who make this place feel like home."
        />
      </Reveal>

      {posts.length > 0 ? (
        <div className="mt-12 grid gap-7 md:grid-cols-3">
          {posts.map((post, index) => (
            <Reveal key={post.id} delay={index * 0.06} className="h-full">
              <Card variant="interactive" className="flex h-full flex-col">
                <ImageFrame
                  src={post.image}
                  alt={post.title}
                  ratio="landscape"
                  hoverGroup="parent"
                  sizes="(max-width: 768px) 100vw, 33vw"
                />
                <div className="flex flex-1 flex-col p-6">
                  <div className="flex items-center justify-between gap-4">
                    <Badge tone="secondary">{post.category}</Badge>
                    <span className="type-label-sm tabular-nums text-on-surface-variant">
                      {displayDate(post.date)}
                    </span>
                  </div>
                  <h3 className="type-headline-sm mt-4 text-balance text-on-surface">
                    {post.title}
                  </h3>
                  <p className="type-body-sm mt-3 flex-1 text-on-surface-variant">
                    {post.excerpt}
                  </p>
                  <div className="mt-6 flex items-center justify-between gap-4 border-t border-outline-variant/50 pt-5">
                    <span className="type-label-sm text-on-surface-variant">
                      {post.readTime}
                    </span>
                    <button
                      type="button"
                      onClick={() => setActivePost(post)}
                      className="type-label-md inline-flex items-center gap-1.5 uppercase text-primary transition-colors duration-150 hover:text-primary-container"
                    >
                      Read Story
                      <ArrowRightIcon className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </Card>
            </Reveal>
          ))}
        </div>
      ) : (
        <div className="mt-12 rounded-xs border border-dashed border-outline-variant bg-surface-low p-10 text-center">
          <p className="type-title-md text-on-surface">
            Stories are being gathered.
          </p>
          <p className="type-body-sm mt-1 text-on-surface-variant">
            Check back soon for notes from the hillside.
          </p>
        </div>
      )}

      {showViewMore ? (
        <div className="mt-8 flex justify-center">
          <Button href="/journal" variant="outline" size="md" iconRight={<ArrowRightIcon className="h-4 w-4" />}>
            View more
          </Button>
        </div>
      ) : null}

      <Modal
        open={activePost !== null}
        onClose={() => setActivePost(null)}
        title={activePost?.title}
        description={
          activePost
            ? `${activePost.category} · ${displayDate(activePost.date)} · ${activePost.readTime}`
            : undefined
        }
        width="md"
        footer={
          <Button variant="outline" size="sm" onClick={() => setActivePost(null)}>
            Close Article
          </Button>
        }
      >
        {activePost ? (
          <article className="space-y-5">
            <ImageFrame
              src={activePost.image}
              alt={activePost.title}
              ratio="landscape"
              zoomOnHover={false}
              sizes="(max-width: 640px) 100vw, 576px"
            />
            {activePost.body.map((paragraph) => (
              <p key={paragraph} className="type-body-md text-on-surface-variant">
                {paragraph}
              </p>
            ))}
          </article>
        ) : null}
      </Modal>
    </Section>
  );
}
