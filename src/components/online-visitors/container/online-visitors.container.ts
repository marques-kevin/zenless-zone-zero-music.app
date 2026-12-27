import { connect, ConnectedProps } from "react-redux";
import { actions } from "@/redux/actions";
import { RootState } from "@/redux/store";

const mapState = (state: RootState) => ({
  online_visitors: state.global.online_visitors,
});

const mapDispatch = (dispatch: any) => ({
  onFetch: () => {
    dispatch(actions.global.$fetch_online_visitors());
  },
});

export const connector = connect(mapState, mapDispatch);
export type ContainerProps = ConnectedProps<typeof connector>;
