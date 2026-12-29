import Link from "next/link";
import {
  buttonVariants,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui";

export default function CommunityNotFound() {
  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col py-12">
      <Card variant="default" className="p-8 text-center">
        <CardHeader className="items-center">
          <p className="font-mono text-caption uppercase tracking-[0.08em] text-secondary">
            404
          </p>
          <CardTitle className="text-display-md">Community not found</CardTitle>
          <CardDescription className="max-w-md">
            This community does not exist or may have been removed.
          </CardDescription>
        </CardHeader>
        <CardContent className="mt-6 flex justify-center">
          <Link
            href="/communities"
            className={buttonVariants({ variant: "primary", size: "md" })}
          >
            Back to Communities
          </Link>
        </CardContent>
      </Card>
    </div>
  );
}
