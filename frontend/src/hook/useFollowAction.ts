import { useCallback, useRef, useState } from "react";
import { useDispatch } from "react-redux";

import { followUser, unfollowUser, processFollowRequest } from "../store/ducks/user/actionCreators";

interface UseFollowActionOptions {
    userId: number;
    isPrivateProfile?: boolean;
    isFollower?: boolean;
    tweetId?: number;
}

interface UseFollowActionResult {
    isLoading: boolean;
    handleFollow: () => void;
    handleUnfollow: () => void;
    handleProcessFollowRequest: () => void;
}

const DEBOUNCE_DELAY = 300;

export const useFollowAction = ({
    userId,
    isPrivateProfile = false,
    isFollower = false,
    tweetId
}: UseFollowActionOptions): UseFollowActionResult => {
    const dispatch = useDispatch();
    const [isLoading, setIsLoading] = useState(false);
    const processingRef = useRef(false);
    const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

    const executeAction = useCallback((action: () => void) => {
        if (processingRef.current) return;

        if (timeoutRef.current) {
            clearTimeout(timeoutRef.current);
        }

        timeoutRef.current = setTimeout(() => {
            if (processingRef.current) return;

            processingRef.current = true;
            setIsLoading(true);

            try {
                action();
            } finally {
                setTimeout(() => {
                    processingRef.current = false;
                    setIsLoading(false);
                }, 500);
            }
        }, DEBOUNCE_DELAY);
    }, []);

    const handleFollow = useCallback(() => {
        executeAction(() => {
            if (isPrivateProfile && !isFollower) {
                dispatch(processFollowRequest(userId));
            } else {
                dispatch(followUser({ userId, tweetId }));
            }
        });
    }, [executeAction, userId, isPrivateProfile, isFollower, tweetId, dispatch]);

    const handleUnfollow = useCallback(() => {
        executeAction(() => {
            if (isPrivateProfile && !isFollower) {
                dispatch(processFollowRequest(userId));
            } else {
                dispatch(unfollowUser({ userId, tweetId }));
            }
        });
    }, [executeAction, userId, isPrivateProfile, isFollower, tweetId, dispatch]);

    const handleProcessFollowRequest = useCallback(() => {
        executeAction(() => {
            dispatch(processFollowRequest(userId));
        });
    }, [executeAction, userId, dispatch]);

    return {
        isLoading,
        handleFollow,
        handleUnfollow,
        handleProcessFollowRequest
    };
};
