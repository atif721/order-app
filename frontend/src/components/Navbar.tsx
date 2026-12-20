import { Link } from "react-router-dom";

const Navbar = () => {
  return (
    <header className="sticky top-0 z-10 border-b bg-white">
      <nav className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4">
        <Link to="/" className="text-xl font-bold text-gray-900">
          ShoeHub
        </Link>
        <Link to="/" className="text-sm text-gray-600 hover:text-gray-900">
          All Shoes
        </Link>
      </nav>
    </header>
  );
};

export default Navbar;
