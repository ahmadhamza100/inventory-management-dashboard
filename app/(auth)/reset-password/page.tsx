"use client"

import { use, useEffect } from "react"
import NextLink from "next/link"
import { Link } from "@/components/link"
import { resetPasswordSchema } from "@/validations/auth"
import { zodResolver } from "@hookform/resolvers/zod"
import { Controller, useForm } from "react-hook-form"
import {
  Button,
  TextField,
  Input,
  FieldError,
  Label,
  toast,
  buttonVariants,
  cn
} from "@heroui/react"
import { Logo } from "@/components/logo"
import { createClient } from "@/utils/supabase/client"
import { ROUTES } from "@/utils/routes"
import { IconMail } from "@tabler/icons-react"
import { FormError } from "@/components/form-error"
import { env } from "@/env.config"

export default function ResetPasswordPage({
  searchParams
}: PageProps<"/reset-password">) {
  const supabase = createClient()

  // Set by /auth/callback when an email link is expired or invalid.
  const { error: linkError } = use(searchParams)

  const form = useForm({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: {
      email: ""
    }
  })

  useEffect(() => {
    if (typeof linkError === "string") {
      form.setError("root", { message: linkError })
    }
  }, [linkError, form])

  const onSubmit = form.handleSubmit(async (data) => {
    const baseUrl = env.NEXT_PUBLIC_APP_URL || window.location.origin
    const next = encodeURIComponent(ROUTES.updatePassword)
    const redirectTo = `${baseUrl}${ROUTES.authCallback}?next=${next}`

    const { error } = await supabase.auth.resetPasswordForEmail(data.email, {
      redirectTo
    })

    if (error) {
      form.setError("root", { message: error.message })
    } else {
      toast.success("Reset link sent")
    }
  })

  const { isSubmitting, isSubmitSuccessful } = form.formState

  if (isSubmitSuccessful) {
    return (
      <div className="w-full max-w-sm">
        <header className="space-y-2 text-center">
          <Logo
            href={ROUTES.login}
            className="mx-auto size-10 text-foreground"
          />
          <h1 className="text-xl font-semibold">Check your email</h1>
        </header>

        <div className="mt-8 space-y-6">
          <div className="border-default-200 bg-default-50/50 flex flex-col items-center gap-4 rounded-lg border p-6">
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-success/10">
              <IconMail className="size-8 text-success" />
            </div>
            <div className="space-y-1 text-center">
              <p className="text-sm font-medium text-foreground">
                Reset link sent
              </p>
              <p className="text-default-500 text-xs">
                We&apos;ve sent a password reset link to your email address.
                Please check your inbox and follow the instructions.
              </p>
            </div>
          </div>

          <div className="space-y-3">
            <NextLink
              href={ROUTES.login}
              className={cn(
                buttonVariants({ variant: "primary", size: "md" }),
                "flex w-full items-center justify-center"
              )}
            >
              Back to sign in
            </NextLink>
            <p className="text-default-400 text-center text-xs">
              Didn&apos;t receive the email? Check your spam folder or{" "}
              <button
                type="button"
                onClick={() => form.reset()}
                className="text-primary font-medium hover:underline"
              >
                try again
              </button>
            </p>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="w-full max-w-sm">
      <header className="space-y-2 text-center">
        <Logo href={ROUTES.login} className="mx-auto size-10 text-foreground" />
        <h1 className="text-xl font-semibold">Reset your password</h1>
        <p className="text-default-500 text-sm">
          Enter your email and we&apos;ll send you a reset link
        </p>
      </header>

      <form onSubmit={onSubmit} className="mt-8 mb-6 flex flex-col gap-4">
        <FormError form={form} />

        <Controller
          control={form.control}
          name="email"
          render={({ field, fieldState }) => (
            <TextField
              isInvalid={fieldState.invalid}
              isDisabled={isSubmitting}
              name={field.name}
              onBlur={field.onBlur}
              onChange={field.onChange}
              value={field.value}
              ref={field.ref}
            >
              <Label>Email</Label>
              <Input
                type="email"
                placeholder="you@example.com"
                aria-label="Email"
              />
              <FieldError>{fieldState.error?.message}</FieldError>
            </TextField>
          )}
        />

        <Button
          type="submit"
          variant="primary"
          className="w-full"
          isDisabled={isSubmitting}
        >
          {isSubmitting ? "Sending reset link…" : "Send reset link"}
        </Button>
      </form>

      <div className="flex items-center justify-center">
        <Link
          href={ROUTES.login}
          className="text-sm"
          aria-disabled={isSubmitting}
          tabIndex={isSubmitting ? -1 : undefined}
        >
          Back to sign in
        </Link>
      </div>
    </div>
  )
}
