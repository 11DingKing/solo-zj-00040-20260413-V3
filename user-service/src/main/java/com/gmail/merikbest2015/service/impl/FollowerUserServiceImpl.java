package com.gmail.merikbest2015.service.impl;

import com.gmail.merikbest2015.broker.producer.FollowRequestUserProducer;
import com.gmail.merikbest2015.broker.producer.FollowUserNotificationProducer;
import com.gmail.merikbest2015.broker.producer.FollowUserProducer;
import com.gmail.merikbest2015.constants.UserSuccessMessage;
import com.gmail.merikbest2015.model.User;
import com.gmail.merikbest2015.repository.FollowerUserRepository;
import com.gmail.merikbest2015.repository.UserRepository;
import com.gmail.merikbest2015.repository.projection.BaseUserProjection;
import com.gmail.merikbest2015.repository.projection.FollowerUserProjection;
import com.gmail.merikbest2015.repository.projection.UserProfileProjection;
import com.gmail.merikbest2015.repository.projection.UserProjection;
import com.gmail.merikbest2015.service.AuthenticationService;
import com.gmail.merikbest2015.service.FollowerUserService;
import com.gmail.merikbest2015.service.util.UserServiceHelper;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
public class FollowerUserServiceImpl implements FollowerUserService {

    private final UserRepository userRepository;
    private final FollowerUserRepository followerUserRepository;
    private final AuthenticationService authenticationService;
    private final UserServiceHelper userServiceHelper;
    private final FollowUserProducer followUserProducer;
    private final FollowRequestUserProducer followRequestUserProducer;
    private final FollowUserNotificationProducer followUserNotificationProducer;

    @Override
    public Page<UserProjection> getFollowers(Long userId, Pageable pageable) {
        userServiceHelper.validateUserProfile(userId);
        return followerUserRepository.getFollowersById(userId, pageable);
    }

    @Override
    public Page<UserProjection> getFollowing(Long userId, Pageable pageable) {
        userServiceHelper.validateUserProfile(userId);
        return followerUserRepository.getFollowingById(userId, pageable);
    }

    @Override
    public Page<FollowerUserProjection> getFollowerRequests(Pageable pageable) {
        Long authUserId = authenticationService.getAuthenticatedUserId();
        return followerUserRepository.getFollowerRequests(authUserId, pageable);
    }

    @Override
    @Transactional
    public Boolean processFollow(Long userId) {
        User user = userServiceHelper.getUserById(userId);
        User authUser = authenticationService.getAuthenticatedUser();
        userServiceHelper.checkIsUserBlocked(user.getId(), authUser.getId());

        boolean isCurrentlyFollower = followerUserRepository.isFollower(authUser.getId(), user.getId());

        if (isCurrentlyFollower) {
            followerUserRepository.unfollow(authUser.getId(), user.getId());
            boolean isStillFollower = followerUserRepository.isFollower(authUser.getId(), user.getId());
            if (!isStillFollower) {
                followerUserRepository.updateFollowingCount(false, authUser.getId());
                followerUserRepository.updateFollowersCount(false, user.getId());
            }
            userRepository.unsubscribe(authUser.getId(), user.getId());
            followUserProducer.sendFollowUserEvent(user, authUser.getId(), false);
        } else {
            if (!user.isPrivateProfile()) {
                boolean wasFollowerBefore = followerUserRepository.isFollower(authUser.getId(), user.getId());
                followerUserRepository.follow(authUser.getId(), user.getId());
                boolean isFollowerAfter = followerUserRepository.isFollower(authUser.getId(), user.getId());
                if (!wasFollowerBefore && isFollowerAfter) {
                    followerUserRepository.updateFollowingCount(true, authUser.getId());
                    followerUserRepository.updateFollowersCount(true, user.getId());
                }
                followUserNotificationProducer.sendFollowUserNotificationEvent(authUser, user);
                followUserProducer.sendFollowUserEvent(user, authUser.getId(), true);
                return true;
            } else {
                boolean wasRequesting = followerUserRepository.isFollowerRequest(user.getId(), authUser.getId());
                followerUserRepository.addFollowerRequest(authUser.getId(), user.getId());
                boolean isRequestingAfter = followerUserRepository.isFollowerRequest(user.getId(), authUser.getId());
                if (!wasRequesting && isRequestingAfter) {
                    followerUserRepository.updateFollowerRequestsCount(true, user.getId());
                }
                followRequestUserProducer.sendFollowRequestUserEvent(user, authUser.getId(), true);
            }
        }
        return false;
    }

    @Override
    public List<BaseUserProjection> overallFollowers(Long userId) {
        userServiceHelper.validateUserProfile(userId);
        Long authUserId = authenticationService.getAuthenticatedUserId();
        return followerUserRepository.getSameFollowers(userId, authUserId, BaseUserProjection.class);
    }

    @Override
    @Transactional
    public UserProfileProjection processFollowRequestToPrivateProfile(Long userId) {
        User user = userServiceHelper.getUserById(userId);
        Long authUserId = authenticationService.getAuthenticatedUserId();
        userServiceHelper.checkIsUserBlocked(user.getId(), authUserId);
        boolean hasUserFollowRequest;

        boolean isCurrentlyRequesting = followerUserRepository.isFollowerRequest(user.getId(), authUserId);

        if (isCurrentlyRequesting) {
            followerUserRepository.removeFollowerRequest(authUserId, user.getId());
            boolean isStillRequesting = followerUserRepository.isFollowerRequest(user.getId(), authUserId);
            if (!isStillRequesting) {
                followerUserRepository.updateFollowerRequestsCount(false, user.getId());
            }
            hasUserFollowRequest = false;
        } else {
            followerUserRepository.addFollowerRequest(authUserId, user.getId());
            boolean isRequestingAfter = followerUserRepository.isFollowerRequest(user.getId(), authUserId);
            if (!isCurrentlyRequesting && isRequestingAfter) {
                followerUserRepository.updateFollowerRequestsCount(true, user.getId());
            }
            hasUserFollowRequest = true;
        }
        followRequestUserProducer.sendFollowRequestUserEvent(user, authUserId, hasUserFollowRequest);
        return userRepository.getUserById(user.getId(), UserProfileProjection.class).get();
    }

    @Override
    @Transactional
    public String acceptFollowRequest(Long userId) {
        User user = userServiceHelper.getUserById(userId);
        User authUser = authenticationService.getAuthenticatedUser();

        boolean wasRequesting = followerUserRepository.isFollowerRequest(authUser.getId(), user.getId());
        followerUserRepository.removeFollowerRequest(user.getId(), authUser.getId());
        boolean isStillRequesting = followerUserRepository.isFollowerRequest(authUser.getId(), user.getId());
        if (wasRequesting && !isStillRequesting) {
            followerUserRepository.updateFollowerRequestsCount(false, user.getId());
        }

        boolean wasFollower = followerUserRepository.isFollower(user.getId(), authUser.getId());
        followerUserRepository.follow(user.getId(), authUser.getId());
        boolean isFollowerAfter = followerUserRepository.isFollower(user.getId(), authUser.getId());
        if (!wasFollower && isFollowerAfter) {
            followerUserRepository.updateFollowingCount(true, user.getId());
            followerUserRepository.updateFollowersCount(true, authUser.getId());
        }

        followRequestUserProducer.sendFollowRequestUserEvent(user, authUser.getId(), false);
        followUserProducer.sendFollowUserEvent(user, authUser.getId(), true);
        return String.format(UserSuccessMessage.USER_ACCEPTED, userId);
    }

    @Override
    @Transactional
    public String declineFollowRequest(Long userId) {
        User user = userServiceHelper.getUserById(userId);
        User authUser = authenticationService.getAuthenticatedUser();

        boolean wasRequesting = followerUserRepository.isFollowerRequest(authUser.getId(), user.getId());
        followerUserRepository.removeFollowerRequest(user.getId(), authUser.getId());
        boolean isStillRequesting = followerUserRepository.isFollowerRequest(authUser.getId(), user.getId());
        if (wasRequesting && !isStillRequesting) {
            followerUserRepository.updateFollowerRequestsCount(false, user.getId());
        }

        followRequestUserProducer.sendFollowRequestUserEvent(user, authUser.getId(), false);
        return String.format(UserSuccessMessage.USER_DECLINED, userId);
    }
}
