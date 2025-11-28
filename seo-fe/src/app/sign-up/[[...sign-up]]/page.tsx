import { SignUp } from "@clerk/nextjs";

export default function Page() {
  return (
    <div className="grid min-h-[80vh] lg:grid-cols-1">
      <div className="flex flex-1 items-center justify-center">
        <div className="w-full max-w-xs">
          <SignUp forceRedirectUrl={"/dashboard/home"} />
        </div>
      </div>
    </div>
  );
}
