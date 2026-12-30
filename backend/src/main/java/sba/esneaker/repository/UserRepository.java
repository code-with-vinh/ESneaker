package sba.esneaker.repository;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import sba.esneaker.model.User;
import sba.esneaker.model.enums.Role;
import sba.esneaker.model.enums.UserStatus;

import java.util.Optional;

@Repository
public interface UserRepository extends JpaRepository<User, Long> {
    Optional<User> findByEmail(String email);
    boolean existsByEmail(String email);

    @Query("""
            select user
            from User user
            where (:role is null or user.role = :role)
              and (:status is null or user.status = :status)
              and (
                  :keyword is null
                  or lower(user.email) like lower(concat('%', :keyword, '%'))
                  or lower(user.fullName) like lower(concat('%', :keyword, '%'))
                  or lower(coalesce(user.phone, '')) like lower(concat('%', :keyword, '%'))
              )
            """)
    Page<User> searchForAdmin(
            @Param("role") Role role,
            @Param("status") UserStatus status,
            @Param("keyword") String keyword,
            Pageable pageable
    );
}
