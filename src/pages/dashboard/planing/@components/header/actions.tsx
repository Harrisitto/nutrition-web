import { useFetchNutritionistUsers } from "@src/services/tanstack/user/profile";
import { useAppSelector } from "@src/store/store";
import { DownloadClientData } from "../../../@components/downloadClientData";

/** Descarga de los datos del cliente seleccionado */
export const DownloadClient = () => {
  const selectedUserId = useAppSelector((state) => state.config.selectedUserId);
  const users = useFetchNutritionistUsers();
  const selectedUser = users.data?.find((user) => user.id === selectedUserId);

  if (!selectedUser) return null;
  return <DownloadClientData clientId={selectedUser.id} name={selectedUser.name} />;
};
