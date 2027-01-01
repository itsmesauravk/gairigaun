"use client";

import { publicApiFetch } from "@/lib/api/backend";
import { useId, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { Button } from "@/components/ui/Button";
import { InputField } from "@/components/ui/InputField";
import { Modal } from "@/components/ui/Modal";
import { TextareaField } from "@/components/ui/TextareaField";
import { CheckIcon, StarIcon } from "@/components/ui/icons";
import { reviewSchema, type ReviewValues } from "@/lib/validation";
import type { Review } from "@/lib/content";

export function ReviewModal({
  open,
  onClose,
  onSubmitted,
}: {
  open: boolean;
  onClose: () => void;
  onSubmitted: (review: Review) => void;
}) {
  const formId = useId();
  const [submitted, setSubmitted] = useState<Review | null>(null);

  const {
    register,
    handleSubmit,
    setValue,
    setError,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<ReviewValues>({
    resolver: zodResolver(reviewSchema),
    defaultValues: {
      name: "",
      location: "",
      stay: "",
      rating: 0,
      quote: "",
    },
  });

  const rating = watch("rating");

  async function onSubmit(values: ReviewValues) {
    try {
      const response = await publicApiFetch("/api/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });
      const result = (await response.json()) as {
        error?: string;
        review?: Review;
      };
      if (!response.ok || !result.review) {
        throw new Error(
          result.error ?? "Something went wrong. Please try again.",
        );
      }
      setSubmitted(result.review);
      onSubmitted(result.review);
      toast.success("Thank you for your review", {
        description: "Your story is now live on the page.",
      });
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "Something went wrong. Please try again.";
      setError("root", { message });
      toast.error("Review not submitted", { description: message });
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={submitted ? "Thank you for sharing" : "Write a review"}
      description={
        submitted
          ? "Your words help future guests find their way to the hills."
          : "Tell us about your stay, a celebration or a day in the garden."
      }
      width="md"
      footer={
        submitted ? (
          <Button variant="primary" size="md" onClick={onClose}>
            Close
          </Button>
        ) : (
          <>
            <Button variant="ghost" size="md" onClick={onClose}>
              Cancel
            </Button>
            <Button
              type="submit"
              form={formId}
              variant="primary"
              size="md"
              disabled={isSubmitting}
            >
              {isSubmitting ? "Submitting…" : "Submit Review"}
            </Button>
          </>
        )
      }
    >
      {submitted ? (
        <div
          className="flex flex-col items-center gap-4 py-8 text-center"
          role="status"
        >
          <span className="flex h-14 w-14 items-center justify-center rounded-full bg-primary/10 text-primary">
            <CheckIcon className="h-7 w-7" />
          </span>
          <p className="type-headline-sm text-on-surface">
            {submitted.name}, thank you.
          </p>
          <p className="type-body-md max-w-sm text-on-surface-variant">
            Your review has been added to the guest stories. We hope to welcome
            you back to the hills soon.
          </p>
        </div>
      ) : (
        <form
          id={formId}
          onSubmit={handleSubmit(onSubmit, () =>
            toast.error("Please check the highlighted fields."),
          )}
          className="space-y-5"
          noValidate
        >
          <div className="grid gap-5 sm:grid-cols-2">
            <InputField
              id="review-name"
              label="Your name"
              placeholder="Ananya Shrestha"
              autoComplete="name"
              error={errors.name?.message}
              {...register("name")}
            />
            <InputField
              id="review-location"
              label="City / Country"
              placeholder="Kathmandu"
              error={errors.location?.message}
              {...register("location")}
            />
          </div>

          <InputField
            id="review-stay"
            label="What did you visit?"
            placeholder="Garden Villa · Nov 2026"
            hint="Optional — villa, package or event."
            error={errors.stay?.message}
            {...register("stay")}
          />

          <fieldset>
            <legend className="type-label-md uppercase text-on-surface-variant">
              Your rating
            </legend>
            <div className="mt-2 flex items-center gap-1.5">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  aria-label={`${star} ${star === 1 ? "star" : "stars"}`}
                  aria-pressed={rating >= star}
                  onClick={() =>
                    setValue("rating", star, {
                      shouldValidate: true,
                      shouldDirty: true,
                    })
                  }
                  className="rounded-xs p-1 transition-transform duration-150 hover:scale-110"
                >
                  <StarIcon
                    className={
                      rating >= star
                        ? "h-7 w-7 fill-secondary text-secondary"
                        : "h-7 w-7 text-outline-variant"
                    }
                  />
                </button>
              ))}
              <span className="type-body-sm ml-2 text-on-surface-variant">
                {rating > 0
                  ? `${rating} / 5`
                  : "Tap a star to rate your visit"}
              </span>
            </div>
            {errors.rating?.message ? (
              <p className="type-body-sm mt-1.5 text-error">
                {errors.rating.message}
              </p>
            ) : null}
          </fieldset>

          <TextareaField
            id="review-quote"
            label="Your review"
            rows={5}
            placeholder="What made your visit memorable? Share a favourite moment or a note for future guests."
            error={errors.quote?.message}
            hint="Up to 600 characters."
            {...register("quote")}
          />

          {errors.root?.message ? (
            <p
              role="alert"
              className="rounded-xs border border-error/30 bg-error-container px-4 py-3 text-sm text-on-error-container"
            >
              {errors.root.message}
            </p>
          ) : null}
        </form>
      )}
    </Modal>
  );
}
