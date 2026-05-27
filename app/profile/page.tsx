import { auth, currentUser } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import ProfileClient from "./ProfileClient";

export default async function ProfilePage() {
  const { userId } = await auth();

  if (!userId) {
    // Clock skew or not signed in — redirect to home so Clerk can re-authenticate
    redirect("/?profile_redirect=1");
  }

  const user = await currentUser();

  if (!user) {
    redirect("/?profile_redirect=1");
  }

  const email = user.emailAddresses[0]?.emailAddress ?? "";
  const imageUrl = user.imageUrl ?? "";
  const name = user.fullName ?? user.firstName ?? user.username ?? "CronOS Member";

  return (
    <ProfileClient
      userId={userId}
      userEmail={email}
      userImageUrl={imageUrl}
      userName={name}
    />
  );
}

