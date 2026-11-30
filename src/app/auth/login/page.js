import AuthFlow from "@/components/auth/AuthFlow";

export default async function LoginPage({ searchParams }) {
  const query = searchParams ? await searchParams : {};
  return (
    <AuthFlow
      mode="login"
      initialEmail={typeof query.email === "string" ? query.email : ""}
    />
  );
}
