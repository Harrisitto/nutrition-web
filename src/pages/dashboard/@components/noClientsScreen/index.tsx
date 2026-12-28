import { ConfirmSetup } from "./actions";
import { FormSetupProvider } from "./form";
import { Fields } from "./fields";
import { Message, Title } from "./text";

const NoClientsPage = () => {
  return (
    <FormSetupProvider>
      <div className="min-h-screen flex items-center justify-center bg-gray-100">
        <div className="bg-white p-8 rounded-lg shadow-md w-full max-w-lg ">
          <Title />
          <Message />
          <Fields />
          <ConfirmSetup />
        </div>
      </div>
    </FormSetupProvider>
  );
};

export default NoClientsPage;
