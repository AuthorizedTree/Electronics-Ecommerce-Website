
import { Outlet } from "react-router-dom";

import Navbar from "./Navbar";
import Footer from "./Footer";

function Layout() {
    function skipToContent(event) {
        event.preventDefault();

        const mainContent =
            document.getElementById("main-content");

        mainContent?.focus();
        mainContent?.scrollIntoView({
            block: "start"
        });
    }

    return (
        <div className="site-layout">

            <a
                href="#main-content"
                className="skip-navigation"
                onClick={skipToContent}
            >
                Skip to Main Content
            </a>

            <Navbar />

            <main
                id="main-content"
                className="main-content"
                tabIndex={-1}
            >
                <Outlet />
            </main>

            <Footer />

        </div>
    );
}

export default Layout;
