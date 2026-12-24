import { useFetchTxt } from "@src/hooks/helpers/text";
import { useLanguageCode } from "@src/hooks/helpers/language";

const FetchText = ({ fileName }: { fileName: string }) => {
  const text = useFetchTxt({
    relativePath: `privacyPolicy/${fileName}`,
    extension: "txt",
  });

  return (
    <pre className="privacy-text whitespace-pre-wrap break-words overflow-x-auto max-w-full">
      {text}
    </pre>
  );
};

const LangES = () => <FetchText fileName="langEs" />;
const LangEN = () => <FetchText fileName="langEn" />;

export const LangDefault = () => {
  // i18n.language can be a regional variant ("es-ES"), so compare the base language
  const language = useLanguageCode();

  if (language === "es") return <LangES />;
  return <LangEN />;
};
