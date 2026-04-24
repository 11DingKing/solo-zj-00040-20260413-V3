import { useCallback, useRef, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useTranslation } from "react-i18next";

import { processFollowRequest, unfollowUser } from "../../../store/ducks/user/actionCreators";
import {
    selectUserProfileId,
    selectUserProfileIsFollower,
    selectUserProfileIsPrivateProfile
} from "../../../store/ducks/userProfile/selectors";

const DEBOUNCE_DELAY = 300;

export const useUnfollowUserButton = () => {
    const dispatch = useDispatch();
    const userProfileId = useSelector(selectUserProfileId);
    const isPrivateProfile = useSelector(selectUserProfileIsPrivateProfile);
    const isFollower = useSelector(selectUserProfileIsFollower);
    const { t } = useTranslation();
    const [btnText, setBtnText] = useState(t("FOLLOWING", { defaultValue: "Following" }));
    const [isLoading, setIsLoading] = useState(false);
    const processingRef = useRef(false);
    const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

    const handleFollow = useCallback((): void => {
        if (processingRef.current) return;

        if (timeoutRef.current) {
            clearTimeout(timeoutRef.current);
        }

        timeoutRef.current = setTimeout(() => {
            if (processingRef.current) return;

            processingRef.current = true;
            setIsLoading(true);

            try {
                if (isPrivateProfile && !isFollower) {
                    dispatch(processFollowRequest(userProfileId!));
                } else {
                    dispatch(unfollowUser({ userId: userProfileId! }));
                }
            } finally {
                setTimeout(() => {
                    processingRef.current = false;
                    setIsLoading(false);
                }, 500);
            }
        }, DEBOUNCE_DELAY);
    }, [dispatch, userProfileId, isPrivateProfile, isFollower]);

    const onMouseOver = useCallback((): void => {
        setBtnText(t("UNFOLLOW", { defaultValue: "Unfollow" }));
    }, [t]);

    const onMouseLeave = useCallback((): void => {
        setBtnText(t("FOLLOWING", { defaultValue: "Following" }));
    }, [t]);

    return { btnText, handleFollow, onMouseOver, onMouseLeave, isLoading };
};
