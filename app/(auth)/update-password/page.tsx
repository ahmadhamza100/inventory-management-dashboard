"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import NextLink from "next/link"
import { Link } from "@/components/link"
import { newPasswordSchema } from "@/validations/auth"
import { zodResolver } from "@hookform/resolvers/zod"
import { Controller, useForm } from "react-hook-form"
import {
  Button,
  TextField,
  Input,
  FieldError,
  Label,
  Spinner,
  toast,
  buttonVariants,
  cn
} from "@heroui/react"
import { Logo } from "@/components/logo"
import { createClient } from "@/utils/supabase/client"
import { ROUTES } from "@/utils/routes"
import { FormError } from "@/components/form-error"

export default function UpdatePasswordPage() {
  const router = useRouter()
  const [supabase] = useState(createClient)

  // The recovery link signs the user in via /auth/callback. Without that
  // session, updateUser() fails, so check first and explain instead.
  const [session, setSession] = useState<"checking" | "ok" | "missing">(
    "checking"
  )

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => {
      setSession(data.user ? "ok" : "missing")
    })
  }, [supabase])

  const form = useForm({
    resolver: zodResolver(newPasswordSchema),
    defaultValues: {
      newPassword: "",
      confirmPassword: ""
    }
  })

  const onSubmit = form.handleSubmit(async (data) => {
    const { error } = await supabase.auth.updateUser({
      password: data.newPassword
    })

    if (error) {
      form.setError("root", { message: error.message })
    } else {
      toast.success("Password updated")
      router.replace(ROUTES.dashboard)
    }
  })

  const isSubmitting = form.formState.isSubmitting

  if (session === "checking") {
    return <Spinner size="lg" />
  }

  if (session === "missing") {
    return (
      <div className="w-full max-w-sm">
        <header className="space-y-2 text-center">
          <Logo
            href={ROUTES.login}
            className="mx-auto size-10 text-foreground"
          />
          <h1 className="text-xl font-semibold">Reset link expired</h1>
          <p className="text-default-500 text-sm">
            This page only works from a valid password reset link. Request a new
            one and open it in this browser.
          </p>
        </header>

        <NextLink
          href={ROUTES.resetPassword}
          className={cn(
            buttonVariants({ variant: "primary", size: "md" }),
            "mt-8 flex w-full items-center justify-center"
          )}
        >
          Request a new link
        </NextLink>
      </div>
    )
  }

  return (
    <div className="w-full max-w-sm">
      <header className="space-y-2 text-center">
        <Logo href={ROUTES.login} className="mx-auto size-10 text-foreground" />
        <h1 className="text-xl font-semibold">Set new password</h1>
      </header>

      <form onSubmit={onSubmit} className="mt-8 mb-6 flex flex-col gap-4">
        <FormError form={form} />

        <Controller
          control={form.control}
          name="newPassword"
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
              <Label>New password</Label>
              <Input
                type="password"
                placeholder="••••••••"
                aria-label="New password"
              />
              <FieldError>{fieldState.error?.message}</FieldError>
            </TextField>
          )}
        />

        <Controller
          control={form.control}
          name="confirmPassword"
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
              <Label>Confirm password</Label>
              <Input
                type="password"
                placeholder="••••••••"
                aria-label="Confirm password"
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
          {isSubmitting ? "Resetting password…" : "Reset password"}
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
