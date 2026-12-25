import Header from "@/components/Header";
import DemoCheckpoint from "@/components/DemoCheckpoint";

export const metadata = { title: "Try a checkpoint" };

export default function DemoPage() {
  return (
    <>
      <Header />
      <main className="mx-auto w-full max-w-[1440px] px-4 py-8 sm:px-8">
        <h1 className="font-pixel text-4xl">Try a checkpoint</h1>
        <p className="mt-2 mb-6 max-w-2xl text-muted">
          You just watched a chapter about the JavaScript method filter, and the video stopped here. Nothing is saved to
          an account.
        </p>
        <DemoCheckpoint />
      </main>
    </>
  );
}
