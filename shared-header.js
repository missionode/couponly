const headerHTML = `
<header class="bg-white shadow-sm sticky top-0 z-10">
    <nav class="container mx-auto px-4 sm:px-6 lg:px-8">
        <div class="flex items-center justify-between h-16">
            <a href="feed.html" class="flex items-center space-x-2">
                <div class="bg-sky-500 text-white font-bold text-xl w-8 h-8 flex items-center justify-center rounded-lg">C</div>
                <span class="text-2xl font-bold text-slate-800">Couponly</span>
            </a>
            <div class="hidden sm:flex items-center space-x-6">
                <a href="feed.html" class="text-slate-600 hover:text-sky-500 font-medium pb-1 border-b-2 border-transparent hover:border-sky-500 transition-colors">Feed</a>
                <a href="create.html" class="text-slate-600 hover:text-sky-500 font-medium pb-1 border-b-2 border-transparent hover:border-sky-500 transition-colors">Create</a>
                <a href="profile.html" class="text-slate-600 hover:text-sky-500 font-medium pb-1 border-b-2 border-transparent hover:border-sky-500 transition-colors">Profile</a>
                <a href="help.html" class="text-slate-600 hover:text-sky-500 font-medium pb-1 border-b-2 border-transparent hover:border-sky-500 transition-colors">Help</a>
            </div>
            <div class="sm:hidden">
                <button id="mobile-menu-button" class="p-2 text-slate-500 hover:text-slate-700 rounded-md focus:outline-none focus:ring-2 focus:ring-sky-500">
                    <svg class="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 6h16M4 12h16m-7 6h7" /></svg>
                </button>
            </div>
        </div>
    </nav>
    <div id="mobile-menu" class="hidden sm:hidden bg-white border-t border-slate-200">
        <div class="px-2 pt-2 pb-3 space-y-1">
            <a href="feed.html" class="block px-3 py-2 rounded-md text-base font-medium text-slate-700 hover:text-white hover:bg-sky-500">Feed</a>
            <a href="create.html" class="block px-3 py-2 rounded-md text-base font-medium text-slate-700 hover:text-white hover:bg-sky-500">Create</a>
            <a href="profile.html" class="block px-3 py-2 rounded-md text-base font-medium text-slate-700 hover:text-white hover:bg-sky-500">Profile</a>
            <a href="help.html" class="block px-3 py-2 rounded-md text-base font-medium text-slate-700 hover:text-white hover:bg-sky-500">Help</a>
        </div>
    </div>
</header>`;
document.getElementById('header-placeholder').innerHTML = headerHTML;
