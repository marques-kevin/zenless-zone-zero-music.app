import { connect, ConnectedProps } from "react-redux";
import { actions } from "@/redux/actions";
import { RootState } from "@/redux/store";

const mapState = (_state: RootState) => ({});

const mapDispatch = (dispatch: any) => ({
  onFetchIfSeen: (): Promise<boolean> =>
    dispatch(actions.rhythm_rave.$rhythm_rave_fetch_if_announcement_seen()),
  onSeen: () => {
    dispatch(actions.rhythm_rave.$rhythm_rave_mark_announcement_seen());
  },
});

export const connector = connect(mapState, mapDispatch);
export type ContainerProps = ConnectedProps<typeof connector>;
