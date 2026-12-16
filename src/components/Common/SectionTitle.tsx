const SectionTitle = ({
  title,
  paragraph,
  width = "570px",
  center,
  mb = "100px",
  as = "h2",
}: {
  title: string;
  paragraph: string;
  width?: string;
  center?: boolean;
  mb?: string;
  as?: "h1" | "h2";
}) => {
  const Heading = as;

  return (
    <div
      className={`w-full ${center ? "mx-auto text-center" : ""}`}
      style={{ maxWidth: width, marginBottom: mb }}
    >
      <Heading className="mb-4 text-3xl font-bold leading-tight! text-[var(--yh-text-primary)] sm:text-4xl md:text-[45px]">
        {title}
      </Heading>
      <p className="text-base leading-relaxed! text-[var(--yh-text-secondary)] md:text-lg">
        {paragraph}
      </p>
    </div>
  );
};

export default SectionTitle;
