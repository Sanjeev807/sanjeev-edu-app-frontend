import { useEffect, useState } from 'react';
import { Card, ProgressBar, Table, Container, Row, Col, Button, Spinner } from 'react-bootstrap';
import { Link } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import DashboardLayout from '../../components/DashboardLayout';
import { getUserEnrollments } from '../../services/enrollment';
import { getCourseById } from '../../services/courses';
import { getLessonsByCourseId } from '../../services/lessons';
import { getCourseProgress as getBackendCourseProgress } from '../../services/videoProgress';

function toDisplayText(value, fallback = 'N/A') {
  if (value == null) return fallback;
  if (typeof value === 'string' || typeof value === 'number') return String(value);
  if (Array.isArray(value)) {
    const parts = value.map((item) => toDisplayText(item, '')).filter(Boolean);
    return parts.length ? parts.join(', ') : fallback;
  }
  if (typeof value === 'object') {
    return value?.name || value?.title || value?._id || value?.id || fallback;
  }
  return fallback;
}

async function resolveCourseLessons(course) {
  if (Array.isArray(course?.lessons) && course.lessons.length > 0) {
    return course.lessons;
  }

  const fallbackCourseId = course?.id ?? course?.courseId;
  if (fallbackCourseId == null) {
    return [];
  }

  return getLessonsByCourseId(fallbackCourseId);
}

// Find the next lesson to continue with based on progress
function getNextLessonId(lessons, userId) {
  for (let lesson of lessons) {
    if (!lesson.is_completed && !lesson.completed) {
      return lesson.id;
    }
  }
  
  // If all lessons are watched, return the first lesson
  return lessons[0]?.id;
}

export default function MyLearning() {
  const { user } = useAuth();
  const [enrolledCourses, setEnrolledCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchEnrolledCourses = async () => {
      if (!user) {
        console.warn('❌ No user found in MyLearning');
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        setError(null);
        
        console.warn('🔍 Fetching enrolled courses for My Learning...');
        console.warn('👤 Current user:', user);
        console.warn('🆔 User ID:', user.id);
        console.warn('🔍 User object keys:', Object.keys(user));
        console.warn('🔍 All user properties:', JSON.stringify(user, null, 2));
        
        // Get user's enrollments
        const enrollments = await getUserEnrollments(user.id);
        console.warn('📚 User enrollments found:', enrollments);
        console.warn('📊 Number of enrollments:', enrollments.length);
        console.warn('🔍 Enrollment details:', JSON.stringify(enrollments, null, 2));
        
        if (enrollments.length === 0) {
          console.warn('❌ No enrollments found - showing empty state');
          setEnrolledCourses([]);
          setLoading(false);
          return;
        }
        
        // Fetch course details for each enrollment
        const coursePromises = enrollments.map(async (enrollment, index) => {
          try {
            console.warn(`🔍 [${index + 1}/${enrollments.length}] Fetching course details for enrollment:`, enrollment);
            console.warn(`🔍 Course ID: ${enrollment.course_id}, User ID: ${enrollment.user_id}`);
            
            const course = await getCourseById(enrollment.course_id);
            console.warn(`✅ Course data fetched for course ${enrollment.course_id}:`, course);
            
            const lessons = await resolveCourseLessons(course);
            console.warn(`📖 Lessons found for course ${enrollment.course_id}:`, lessons.length);
            
            const progressData = await getBackendCourseProgress(enrollment.course_id, user.id);
            console.warn(`📊 Progress calculated for course ${enrollment.course_id}:`, progressData);
            
            const courseWithEnrollment = {
              ...course,
              enrollment_id: enrollment.id,
              enrolled_at: enrollment.enrolled_at,
              progress: progressData.progress ?? progressData.percentage ?? 0,
              status: enrollment.status || 'active',
              totalWatched: progressData.completedLectures ?? progressData.completed ?? 0,
              totalDuration: progressData.totalLectures ?? progressData.total ?? lessons.length,
              lessons
            };
            console.warn(`✅ Course details fetched with real progress ${progressData.progress}%:`, courseWithEnrollment);
            return courseWithEnrollment;
          } catch (error) {
            console.error(`❌ Failed to fetch course ${enrollment.course_id}:`, error);
            console.error(`❌ Error details:`, error.message);
            console.error(`❌ Enrollment object:`, enrollment);
            return null;
          }
        });

        const coursesWithDetails = await Promise.all(coursePromises);
        const validCourses = coursesWithDetails.filter(course => course !== null);
        
        // Remove any potential duplicates based on course ID
        const uniqueCourses = validCourses.filter((course, index, self) => 
          index === self.findIndex(c => c.id === course.id)
        );
        
        console.warn('✅ Final enrolled courses with real-time progress:', uniqueCourses);
        console.warn('📊 Number of valid courses:', validCourses.length);
        console.warn('📊 Number of unique courses:', uniqueCourses.length);
        setEnrolledCourses(uniqueCourses);
        
      } catch (error) {
        console.error('❌ Failed to fetch enrolled courses:', error);
        setError(error.message);
      } finally {
        setLoading(false);
      }
    };

    fetchEnrolledCourses();

    // Listen for enrollment changes to refresh the list
    const handleEnrollmentChange = (event) => {
      console.warn('✅ MyLearning received enrollmentChanged event:', event.detail);
      console.warn('🔄 Refreshing My Learning in 500ms...');
      // Refresh after a short delay to ensure backend data is updated
      setTimeout(() => {
        console.warn('🔄 Executing fetchEnrolledCourses() after enrollment...');
        fetchEnrolledCourses();
      }, 500);
    };

    console.warn('📝 Attaching enrollmentChanged event listener to window...');
    window.addEventListener('enrollmentChanged', handleEnrollmentChange);

    return () => {
      console.warn('🔌 Removing enrollmentChanged event listener from window...');
      window.removeEventListener('enrollmentChanged', handleEnrollmentChange);
    };
  }, [user]);

  if (!user) {
    return (
      <DashboardLayout title="My Learning">
      <Container className="py-5 text-center">
        <p>Please log in to view your learning progress.</p>
      </Container>
      </DashboardLayout>
    );
  }

  if (loading) {
    return (
      <DashboardLayout title="My Learning">
      <Container className="py-5 text-center">
        <Spinner animation="border" role="status" className="mb-3">
          <span className="visually-hidden">Loading...</span>
        </Spinner>
        <p>Loading your enrolled courses...</p>
      </Container>
      </DashboardLayout>
    );
  }

  if (error) {
    return (
      <DashboardLayout title="My Learning">
      <Container className="py-5">
        <div className="alert alert-warning">
          <h4>Unable to load enrolled courses</h4>
          <p>{error}</p>
          <Button as={Link} to="/catalog" variant="primary">
            Browse Courses
          </Button>
        </div>
      </Container>
      </DashboardLayout>
    );
  }

  if (enrolledCourses.length === 0) {
    return (
      <DashboardLayout title="My Learning">
      <Container className="py-5">
        <Row className="justify-content-center">
          <Col lg={8} className="text-center">
            <div className="mb-4">
              <i className="bi bi-journal-bookmark display-4 text-muted"></i>
            </div>
            <h2 className="mb-3">No Enrolled Courses Yet</h2>
            <p className="lead text-muted mb-4">
              Start your learning journey by enrolling in courses that interest you.
            </p>
            <Button as={Link} to="/catalog" variant="primary" size="lg">
              Browse Courses
            </Button>
          </Col>
        </Row>
      </Container>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout title="My Learning">
    <Container className="py-5">
      <h1 className="mb-4">My Learning Progress</h1>
      {enrolledCourses.map(course => {
        const lessons = course.lessons || [];
        
        // Use real course progress
        const percent = course.progress || 0;
        
        return (
          <Card className="mb-4 shadow-sm" key={course.id}>
            <Card.Header className="bg-light">
              <div className="d-flex justify-content-between align-items-center">
                <div className="d-flex align-items-center">
                  <img 
                    src={course.thumbnail} 
                    alt={course.title} 
                    className="responsive-img img-my-learning-thumb"
                    loading="lazy"
                  />
                  <div>
                    <h5 className="mb-0">{toDisplayText(course.title, 'Untitled Course')}</h5>
                    <small className="text-muted">{toDisplayText(course.category, 'General')} &bull; {toDisplayText(course.level, 'Beginner')}</small>
                  </div>
                </div>
                <div className="text-end">
                  <div className="mb-1">
                    <span className="badge bg-primary">{percent}% Complete</span>
                  </div>
                  <small className="text-muted">
                    {lessons.length} lesson{lessons.length !== 1 ? 's' : ''}
                  </small>
                </div>
              </div>
            </Card.Header>
            <Card.Body>
              <ProgressBar now={percent} label={`${percent}%`} className="mb-3" />
              <Table size="sm" bordered hover>
                <thead>
                  <tr>
                    <th>Lesson</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {lessons.map(lesson => {
                    return (
                      <tr key={lesson.id}>
                        <td>
                          <div className="d-flex align-items-center">
                            {toDisplayText(lesson.title, 'Untitled Lesson')}
                          </div>
                        </td>
                        <td>
                          <Button
                            as={Link}
                            to={`/student/courses/${course.id}/lessons/${lesson.id}`}
                            variant="outline-primary"
                            size="sm"
                            className="d-flex align-items-center"
                          >
                            <i className="bi bi-play-fill me-1"></i>
                            Play
                          </Button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </Table>
              <div className="d-flex justify-content-end gap-2">
                <Button
                  as={Link}
                  to={`/student/courses/${course.id}`}
                  variant="outline-primary"
                  size="sm"
                >
                  <i className="bi bi-eye me-1"></i>
                  View Course
                </Button>
                <Button
                  as={Link}
                  to={`/student/courses/${course.id}/lessons/${getNextLessonId(lessons, user.id)}`}
                  variant="primary"
                  size="sm"
                >
                  <i className="bi bi-play-fill me-1"></i>
                  Continue Learning
                </Button>
              </div>
            </Card.Body>
          </Card>
        );
      })}
    </Container>
    </DashboardLayout>
  );
}
