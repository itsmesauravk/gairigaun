"use client";

import { useState } from "react";
import { ArrowRightIcon } from "@/components/ui/icons";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { ImageFrame } from "@/components/ui/ImageFrame";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { Reveal } from "@/components/ui/Reveal";
import { Section } from "@/components/ui/Section";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { journalPosts } from "@/lib/content";

export function Journal() {
  const [activePost, setActivePost] = useState<(typeof journalPosts)[number] | null>(
    null,
  );

  return (
    <Section tone="tint" id="journal">
      <Reveal>
        <SectionHeading
          eyebrow="Journal"
          title="Notes from the hillside."
          description="Stories of the land, the kitchen, and the people who make this place feel like home."
        />
      </Reveal>

      <div className="mt-12 grid gap-7 md:grid-cols-3">
        {journalPosts.map((post, index) => (
          <Reveal key={post.title} delay={index * 0.06} className="h-full">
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
                    {post.date}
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

      <div className="mt-8 flex justify-center">
        <Button href="/journal" variant="outline" size="md" iconRight={<ArrowRightIcon className="h-4 w-4" />}>
          See more
        </Button>
      </div>

      <Modal
        open={activePost !== null}
        onClose={() => setActivePost(null)}
        title={activePost?.title}
        description={
          activePost
            ? `${activePost.category} · ${activePost.date} · ${activePost.readTime}`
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
