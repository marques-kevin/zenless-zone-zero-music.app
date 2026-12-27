import { connect, ConnectedProps } from "react-redux";
import { RootState } from "@/redux/store";

const mapState = (state: RootState) => ({
  online_visitors: state.global.online_visitors,
});

export const connector = connect(mapState);
export type ContainerProps = ConnectedProps<typeof connector>;
