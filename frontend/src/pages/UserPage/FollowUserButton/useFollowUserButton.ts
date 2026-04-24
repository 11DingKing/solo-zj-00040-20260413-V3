import { useCallback, useRef, useState } from "react";
import { useDispatch, useSelector } from "react-redux";

import { followUser, processFollowRequest } from "../../../store/ducks/user/actionCreators";
import { selectUserProfileId, selectUserProfileIsPrivateProfile } from "../../../store/ducks/userProfile/selectors";

const DEBOUNCE_DELAY = 300;

export const useFollowUserButton = () => {
    const dispatch = useDispatch();
    const userProfileId = useSelector(selectUserProfileId);
    const isPrivateProfile = useSelector(selectUserProfileIsPrivateProfile);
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
                if (isPrivateProfile) {
                    dispatch(processFollowRequest(userProfileId!));
                } else {
                    dispatch(followUser({ userId: userProfileId! }));
                }
            } finally {
                setTimeout(() => {
                    processingRef.current = false;
                    setIsLoading(false);
                }, 500);
            }
        }, DEBOUNCE_DELAY);
    }, [dispatch, userProfileId, isPrivateProfile]);

    return { handleFollow, isLoading };
};
