import { connect, ConnectedProps } from "react-redux";
import { MODAL_KEYS } from "@/constants/modal-keys";
import { actions } from "@/redux/actions";
import { RootState } from "@/redux/store";

const mapState = (state: RootState, props: { git_version: string }) => ({
  git_version: props.git_version,
  is_authenticated: state.auth.authenticated,
  profile_picture: state.auth.profile_picture,
  ladder_selection: state.ladder.selection,
});

const mapDispatch = (dispatch: any) => ({
  onPlayRadio: () => {
    dispatch(actions.player.$player_play_radio());
  },
  onAskMusic: () => {
    dispatch(actions.ask_musics.$ask_musics_open_modal());
  },
  onSupport: () => {
    dispatch(
      actions.global.$analytics({
        category: "buy-me-coffee",
        action: "button-navbar-clicked",
      })
    );
    dispatch(actions.modals.$open({ key: MODAL_KEYS["buy-me-coffee"] }));
  },
  /** Reports the tap on "Install", for `useInstallApp`. */
  onClick: () => {
    dispatch(
      actions.global.$analytics({
        category: "download-app",
        action: "button-navbar-clicked",
      })
    );
  },
  onOpenDownloadAppIOSModal: () => {
    dispatch(actions.modals.$open({ key: MODAL_KEYS["download-app-ios"] }));
  },
  onLogin: () => {
    dispatch(actions.auth.$authenticateWithGoogle());
  },
  onLogout: () => {
    dispatch(actions.auth.$logout());
  },
  onChangeProfilePicture: () => {
    dispatch(
      actions.modals.$open({ key: MODAL_KEYS["change-profile-picture"] })
    );
  },
  onChangeLanguage: () => {
    dispatch(actions.modals.$open({ key: MODAL_KEYS["change-language"] }));
  },
});

export const connector = connect(mapState, mapDispatch);
export type ContainerProps = ConnectedProps<typeof connector>;
