import { LangDefault } from "./@components/documentation";
import { OpenFoodFactsAttribution } from "./@components/openFoodFacts";
import { Description, Title } from "./@components/text";

const PagePrivacyPolicy = () => {
  return (
    <div className="p-4">
      <Title />
      <Description />
      <div className="p-10">
        <LangDefault />
      </div>
      <OpenFoodFactsAttribution />
    </div>
  );
};

export default PagePrivacyPolicy;
