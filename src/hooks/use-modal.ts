import { useLocation } from "@reach/router";
import { MODAL_KEYS } from "@/constants/modal-keys";
import { getHashValue, hasHashKey } from "@/lib/utils";

export const extract_hash_value = (params: {
  hash: string;
  key: keyof typeof MODAL_KEYS;
}) => {
  return getHashValue({ hash: params.hash, key: params.key });
};

export const useModal = (key: keyof typeof MODAL_KEYS) => {
  const location = useLocation();

  const isOpen = hasHashKey({ hash: location?.hash, key: MODAL_KEYS[key] });
  const value = extract_hash_value({
    hash: location?.hash,
    key,
  });

  return { isOpen, value };
};
