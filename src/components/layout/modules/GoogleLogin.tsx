"use client";

import { GoogleLogin } from "@react-oauth/google";
import { useQueryClient } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";
import { useRouter } from "next/navigation";
import type { FetchError } from "ofetch";
import { toast } from "@/components/ui/toast";
import { useGoogleOAuth } from "@/hooks";

export default function GoogleLoginComponent() {
  const router = useRouter();
  const { mutate: googleLogin, isPending } = useGoogleOAuth();
  const queryClient = useQueryClient();

  const handleGoogleSuccess = (credentialResponse: { credential?: string }) => {
    const idToken = credentialResponse.credential;

    if (!idToken) {
      toast.add({
        title: "Google OAuth Failed",
        description: "Something went wrong. Please try again",
        type: "error",
      });

      return;
    }

    googleLogin(
      { idToken },
      {
        onSuccess: async () => {
          await queryClient.invalidateQueries({
            queryKey: ["user"],
          });

          toast.add({
            title: "Logged in Successfully",
            description: "Welcome back",
            type: "success",
          });

          router.push("/");
        },

        onError: (err: FetchError) => {
          const errorMessage =
            err.data?.message ??
            err.data?.errors?.[0]?.message ??
            err.message ??
            "Something went wrong. Please try again";

          toast.add({
            title: "Google OAuth Failed",
            description: errorMessage,
            type: "error",
          });
        },
      },
    );
  };

  const handleGoogleError = () => {
    toast.add({
      title: "Google OAuth Failed",
      description:
        "Google sign-in could not be completed. Please try again or use email and password.",
      type: "error",
    });
  };

  return (
    <div className="flex w-full justify-center">
      {isPending ? (
        <button
          type="button"
          disabled
          className="flex h-10 w-full items-center justify-center gap-2 rounded-full border border-border bg-background px-4 text-sm font-medium text-muted-foreground opacity-80"
        >
          <Loader2 className="h-4 w-4 animate-spin" />
          <span>Signing in with Google...</span>
        </button>
      ) : (
        <GoogleLogin
          theme="outline"
          shape="pill"
          text="continue_with"
          width="320"
          onSuccess={handleGoogleSuccess}
          onError={handleGoogleError}
        />
      )}
    </div>
  );
}
