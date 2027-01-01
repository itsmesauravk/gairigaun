"use client";

import { publicApiFetch } from "@/lib/api/backend";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { Button } from "@/components/ui/Button";
import { InputField } from "@/components/ui/InputField";
import { SendIcon } from "@/components/ui/icons";
import { newsletterSchema, type NewsletterValues } from "@/lib/validation";

export function NewsletterForm() {
  const [subscribedEmail, setSubscribedEmail] = useState("");

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<NewsletterValues>({
    resolver: zodResolver(newsletterSchema),
    defaultValues: { email: "" },
  });

  async function onSubmit(values: NewsletterValues) {
    try {
      const response = await publicApiFetch("/api/newsletter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });
      const result = (await response.json()) as { error?: string };
      if (!response.ok) {
        throw new Error(result.error ?? "Subscription failed. Please try again.");
      }
      setSubscribedEmail(values.email);
      toast.success("You're on the list", {
        description: "Letters from the garden will arrive with the next season.",
      });
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "Subscription failed. Please try again.";
      toast.error("Subscription failed", { description: message });
    }
  }

  if (subscribedEmail) {
    return (
      <p role="status" className="type-body-md text-on-primary/85">
        Thank you — we will write to {subscribedEmail} with the next letter from
        the garden.
      </p>
    );
  }

  return (
    <form
      onSubmit={handleSubmit(onSubmit, () =>
        toast.error("Please enter a valid email address."),
      )}
      className="flex flex-col gap-3 sm:flex-row sm:items-end"
      noValidate
    >
      <InputField
        type="email"
        label="Email address"
        placeholder="you@example.com"
        tone="on-dark"
        autoComplete="email"
        disabled={isSubmitting}
        error={errors.email?.message}
        className="flex-1"
        {...register("email")}
      />
      <Button
        type="submit"
        variant="secondary"
        size="md"
        className="shrink-0"
        disabled={isSubmitting}
        iconRight={<SendIcon className="h-4 w-4" />}
      >
        {isSubmitting ? "Subscribing…" : "Subscribe"}
      </Button>
    </form>
  );
}
