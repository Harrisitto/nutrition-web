import { useFetchNutritionistUsers } from "@src/services/tanstack/user/profile";
import { useAppSelector } from "@src/store/store";

export const UserName = () => {
  const selectedUserId = useAppSelector((state) => state.config.selectedUserId);
  const users = useFetchNutritionistUsers();
  const selectedUser = users.data?.find(
    (user) => user.id === selectedUserId,
  );

  if (!selectedUser) return null;
  return (
    <h1 className="text-3xl font-bold text-text-title">{selectedUser?.name}</h1>
  );
};
