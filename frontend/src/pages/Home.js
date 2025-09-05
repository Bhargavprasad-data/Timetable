import React from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { 
  GraduationCap, 
  Users, 
  Shield, 
  Clock, 
  BookOpen, 
  Calendar,
  ArrowRight,
  CheckCircle,
  Building2
} from 'lucide-react';
import './Home.css';

const Home = () => {
  const features = [
    {
      icon: <Clock className="w-8 h-8" />,
      title: "Smart Scheduling",
      description: "Automated timetable generation with intelligent conflict resolution"
    },
    {
      icon: <BookOpen className="w-8 h-8" />,
      title: "Subject Management",
      description: "Comprehensive subject and curriculum management system"
    },
    {
      icon: <Users className="w-8 h-8" />,
      title: "Faculty Coordination",
      description: "Efficient faculty assignment and schedule coordination"
    },
    {
      icon: <Calendar className="w-8 h-8" />,
      title: "Real-time Updates",
      description: "Instant notifications and real-time timetable updates"
    }
  ];

  const userTypes = [
    {
      title: "Students",
      description: "Access your personalized timetable and class schedules",
      icon: <GraduationCap className="w-12 h-12" />,
      color: "from-blue-500 to-blue-600",
      link: "/login?role=student",
      features: ["View class schedules", "Track assignments", "Access study materials"]
    },
    {
      title: "Faculty",
      description: "Manage your teaching schedule and class assignments",
      icon: <Users className="w-12 h-12" />,
      color: "from-green-500 to-green-600",
      link: "/login?role=faculty",
      features: ["View teaching schedule", "Track free hours", "Manage assignments"]
    },
    {
      title: "Administrators",
      description: "Generate and manage timetables for the entire institution",
      icon: <Shield className="w-12 h-12" />,
      color: "from-purple-500 to-purple-600",
      link: "/login?role=admin",
      features: ["Generate timetables", "Manage departments", "Assign faculty"]
    }
  ];

  return (
    <div className="home-page">
      {/* Header */}
      <header className="home-header">
        <div className="home-header-container">
          <div className="home-logo">
            <Calendar className="home-logo-icon" />
            <span className="home-logo-text">Timetable</span>
          </div>
          <div className="home-header-buttons">
            <Link to="/login" className="home-header-button home-header-button-login">
              LOGIN
            </Link>
            <Link to="/register" className="home-header-button home-header-button-register">
              REGISTER
            </Link>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="home-main">
        <div className="home-main-container">
          {/* Background Calendar Icon */}
          <div className="home-bg-calendar">
            <Calendar className="home-bg-calendar-icon" />
          </div>

          {/* Main Content */}
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
            className="home-content"
          >
            <h1 className="home-title">
              College
              <span className="home-title-engineering">
                Engineering
              </span>
            </h1>
            
            <p className="home-subtitle">
              Streamline your academic scheduling with our intelligent timetable management system
            </p>
            
            <div className="home-buttons">
              <Link
                to="/register"
                className="home-button home-button-primary"
              >
                GET STARTED
                <ArrowRight className="home-button-icon" />
              </Link>
              <Link
                to="/login"
                className="home-button home-button-secondary"
              >
                SIGN IN
              </Link>
            </div>
          </motion.div>
        </div>
      </main>

      {/* Background Elements */}
      <div className="home-bg-elements">
        <div className="home-bg-circle home-bg-circle-1"></div>
        <div className="home-bg-circle home-bg-circle-2"></div>
        <div className="home-bg-circle home-bg-circle-3"></div>
        <div className="home-bg-shape home-bg-shape-1"></div>
        <div className="home-bg-shape home-bg-shape-2"></div>
      </div>

      {/* Features Section */}
      <section className="home-features-section">
        <div className="home-features-container">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
            className="text-center mb-8"
          >
            <h2 className="text-4xl font-bold text-gray-800 mb-4">
              Powerful Features
            </h2>
            <p className="text-xl text-gray-600 max-w-2xl mx-auto">
              Everything you need to manage academic schedules efficiently
            </p>
          </motion.div>

          <div className="home-features-grid">
            {features.map((feature, index) => (
              <motion.div
                key={index}
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: index * 0.1 }}
                className="home-feature-card"
              >
                <div className="text-blue-600 mb-4 flex justify-center">
                  {feature.icon}
                </div>
                <h3 className="text-xl font-semibold mb-2 text-gray-800">
                  {feature.title}
                </h3>
                <p className="text-gray-600">
                  {feature.description}
                </p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* User Types Section */}
      <section className="home-user-types-section">
        <div className="home-user-types-container">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
            className="text-center mb-8"
          >
            <h2 className="text-4xl font-bold text-gray-800 mb-4">
              Choose Your Role
            </h2>
            <p className="text-xl text-gray-600 max-w-2xl mx-auto">
              Access the system based on your role in the institution
            </p>
          </motion.div>

          <div className="home-user-types-grid">
            {userTypes.map((userType, index) => (
              <motion.div
                key={index}
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: index * 0.2 }}
                whileHover={{ y: -10 }}
                className="home-user-type-card group"
              >
                <div className={`w-20 h-20 rounded-full bg-gradient-to-r ${userType.color} flex items-center justify-center text-white mb-6 group-hover:scale-110 transition-transform duration-300`}>
                  {userType.icon}
                </div>
                
                <h3 className="text-2xl font-bold mb-3 text-gray-800">
                  {userType.title}
                </h3>
                
                <p className="text-gray-600 mb-6">
                  {userType.description}
                </p>

                <ul className="space-y-2 mb-6">
                  {userType.features.map((feature, featureIndex) => (
                    <li key={featureIndex} className="flex items-center text-sm text-gray-600">
                      <CheckCircle className="w-4 h-4 text-green-500 mr-2 flex-shrink-0" />
                      {feature}
                    </li>
                  ))}
                </ul>

                <Link
                  to={userType.link}
                  className={`btn btn-primary w-full justify-center group-hover:scale-105 transition-transform duration-300`}
                >
                  Access {userType.title}
                  <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                </Link>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Stats Section */}
      <section className="py-12 bg-gradient-to-r from-blue-600 to-purple-600">
        <div className="container mx-auto px-4">
          <div className="grid grid-4 text-center text-white">
            <motion.div
              initial={{ opacity: 0, scale: 0.8 }}
              whileInView={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.5 }}
            >
              <div className="text-4xl font-bold mb-2">500+</div>
              <div className="text-lg opacity-90">Students</div>
            </motion.div>
            <motion.div
              initial={{ opacity: 0, scale: 0.8 }}
              whileInView={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.5, delay: 0.1 }}
            >
              <div className="text-4xl font-bold mb-2">50+</div>
              <div className="text-lg opacity-90">Faculty</div>
            </motion.div>
            <motion.div
              initial={{ opacity: 0, scale: 0.8 }}
              whileInView={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.5, delay: 0.2 }}
            >
              <div className="text-4xl font-bold mb-2">10+</div>
              <div className="text-lg opacity-90">Departments</div>
            </motion.div>
            <motion.div
              initial={{ opacity: 0, scale: 0.8 }}
              whileInView={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.5, delay: 0.3 }}
            >
              <div className="text-4xl font-bold mb-2">100%</div>
              <div className="text-lg opacity-90">Efficiency</div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Department Information Section */}
      <section className="py-12 bg-white">
        <div className="container mx-auto px-4">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
            className="text-center mb-8"
          >
            <h2 className="text-4xl font-bold text-gray-800 mb-4">
              Our Departments
            </h2>
            <p className="text-xl text-gray-600 max-w-2xl mx-auto">
              Comprehensive engineering departments with state-of-the-art facilities
            </p>
          </motion.div>

          <div className="grid grid-4 gap-6">
            {[
              { name: 'CSE', fullName: 'Computer Science Engineering', students: 120, faculty: 15, color: 'from-blue-500 to-blue-600' },
              { name: 'ECE', fullName: 'Electronics & Communication', students: 100, faculty: 12, color: 'from-green-500 to-green-600' },
              { name: 'EEE', fullName: 'Electrical & Electronics', students: 90, faculty: 10, color: 'from-purple-500 to-purple-600' },
              { name: 'MECH', fullName: 'Mechanical Engineering', students: 110, faculty: 14, color: 'from-orange-500 to-orange-600' }
            ].map((dept, index) => (
              <motion.div
                key={index}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: index * 0.1 }}
                className="card text-center group hover:shadow-xl transition-shadow"
              >
                <div className={`w-16 h-16 rounded-full bg-gradient-to-r ${dept.color} flex items-center justify-center text-white mx-auto mb-4 group-hover:scale-110 transition-transform`}>
                  <span className="font-bold text-lg">{dept.name}</span>
                </div>
                <h3 className="text-lg font-semibold mb-2 text-gray-800">{dept.fullName}</h3>
                <div className="grid grid-2 gap-2 text-sm">
                  <div className="text-blue-600 font-semibold">{dept.students} Students</div>
                  <div className="text-green-600 font-semibold">{dept.faculty} Faculty</div>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Academic Calendar Section */}
      <section className="py-20 bg-gray-50">
        <div className="container mx-auto px-4">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
            className="text-center mb-16"
          >
            <h2 className="text-4xl font-bold text-gray-800 mb-4">
              Academic Calendar
            </h2>
            <p className="text-xl text-gray-600 max-w-2xl mx-auto">
              Important dates and events for the academic year
            </p>
          </motion.div>

          <div className="grid grid-2 gap-8">
            <motion.div
              initial={{ opacity: 0, x: -30 }}
              whileInView={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.8 }}
              className="card"
            >
              <h3 className="text-2xl font-bold mb-6 text-gray-800">Semester 1 (August - December)</h3>
              <div className="space-y-4">
                {[
                  { date: 'August 1', event: 'Semester Begins', type: 'start' },
                  { date: 'August 15', event: 'Independence Day Holiday', type: 'holiday' },
                  { date: 'September 5', event: 'Teachers Day', type: 'event' },
                  { date: 'October 2', event: 'Gandhi Jayanti Holiday', type: 'holiday' },
                  { date: 'November 15', event: 'Mid-Semester Exams', type: 'exam' },
                  { date: 'December 15', event: 'End Semester Exams', type: 'exam' },
                  { date: 'December 25', event: 'Christmas Holiday', type: 'holiday' }
                ].map((item, index) => (
                  <div key={index} className="flex items-center space-x-4 p-3 rounded-lg bg-gray-50">
                    <div className={`w-3 h-3 rounded-full ${
                      item.type === 'start' ? 'bg-green-500' :
                      item.type === 'holiday' ? 'bg-red-500' :
                      item.type === 'event' ? 'bg-blue-500' : 'bg-orange-500'
                    }`}></div>
                    <div className="flex-1">
                      <div className="font-semibold text-gray-800">{item.event}</div>
                      <div className="text-sm text-gray-600">{item.date}</div>
                    </div>
                  </div>
                ))}
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, x: 30 }}
              whileInView={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.8 }}
              className="card"
            >
              <h3 className="text-2xl font-bold mb-6 text-gray-800">Semester 2 (January - May)</h3>
              <div className="space-y-4">
                {[
                  { date: 'January 1', event: 'New Year Holiday', type: 'holiday' },
                  { date: 'January 15', event: 'Semester Begins', type: 'start' },
                  { date: 'January 26', event: 'Republic Day Holiday', type: 'holiday' },
                  { date: 'March 8', event: 'Women\'s Day', type: 'event' },
                  { date: 'April 15', event: 'Mid-Semester Exams', type: 'exam' },
                  { date: 'May 1', event: 'Labor Day Holiday', type: 'holiday' },
                  { date: 'May 15', event: 'End Semester Exams', type: 'exam' }
                ].map((item, index) => (
                  <div key={index} className="flex items-center space-x-4 p-3 rounded-lg bg-gray-50">
                    <div className={`w-3 h-3 rounded-full ${
                      item.type === 'start' ? 'bg-green-500' :
                      item.type === 'holiday' ? 'bg-red-500' :
                      item.type === 'event' ? 'bg-blue-500' : 'bg-orange-500'
                    }`}></div>
                    <div className="flex-1">
                      <div className="font-semibold text-gray-800">{item.event}</div>
                      <div className="text-sm text-gray-600">{item.date}</div>
                    </div>
                  </div>
                ))}
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Contact & Support Section */}
      <section className="py-20 bg-gradient-to-r from-gray-800 to-gray-900 text-white">
        <div className="container mx-auto px-4">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
            className="text-center mb-16"
          >
            <h2 className="text-4xl font-bold mb-4">
              Need Help?
            </h2>
            <p className="text-xl opacity-90 max-w-2xl mx-auto">
              Our support team is here to help you with any questions or issues
            </p>
          </motion.div>

          <div className="grid grid-3 gap-8">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
              className="text-center"
            >
              <div className="w-16 h-16 bg-blue-500 rounded-full flex items-center justify-center mx-auto mb-4">
                <Calendar className="w-8 h-8 text-white" />
              </div>
              <h3 className="text-xl font-semibold mb-2">Timetable Support</h3>
              <p className="opacity-80">Get help with timetable generation and scheduling issues</p>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.1 }}
              className="text-center"
            >
              <div className="w-16 h-16 bg-green-500 rounded-full flex items-center justify-center mx-auto mb-4">
                <Users className="w-8 h-8 text-white" />
              </div>
              <h3 className="text-xl font-semibold mb-2">User Support</h3>
              <p className="opacity-80">Technical support for students, faculty, and administrators</p>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.2 }}
              className="text-center"
            >
              <div className="w-16 h-16 bg-purple-500 rounded-full flex items-center justify-center mx-auto mb-4">
                <BookOpen className="w-8 h-8 text-white" />
              </div>
              <h3 className="text-xl font-semibold mb-2">Academic Support</h3>
              <p className="opacity-80">Help with academic planning and curriculum management</p>
            </motion.div>
          </div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.3 }}
            className="text-center mt-12"
          >
            <p className="text-lg opacity-90 mb-4">
              Contact us at: <span className="font-semibold">support@engineeringcollege.edu</span>
            </p>
            <p className="opacity-80">
              Phone: +91-123-456-7890 | Emergency: +91-987-654-3210
            </p>
          </motion.div>
        </div>
      </section>
    </div>
  );
};

export default Home; 